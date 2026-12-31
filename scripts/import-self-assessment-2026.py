import re, json, subprocess, sys

PDF='/home/hatch/workspace/user/files/PICU_Questions_and_Answers.pdf'
# page-aware text: pdftotext without layout, pages separated by \f
raw=subprocess.run(['pdftotext','-enc','UTF-8',PDF,'-'],capture_output=True,text=True).stdout
pages=raw.split('\f')
print('raw pages:', len(pages))

def clean_lines(text):
    lines=[l.strip() for l in text.split('\n')]
    out=[]
    for l in lines:
        if re.fullmatch(r'\d{1,3}', l):  # standalone page number
            continue
        out.append(l)
    return out

def join_wrapped(lines):
    # join lines into paragraphs: a line ending with hyphen joins w/o space; else space
    txt=''
    for l in lines:
        if not l:
            txt+='\n'
            continue
        if txt and not txt.endswith('\n'):
            if txt.endswith('-'):
                txt=txt[:-1]+l
            else:
                txt+=' '+l
        else:
            txt+=l
    paras=[p.strip() for p in txt.split('\n')]
    return '\n\n'.join(p for p in paras if p)

questions={}
answers={}
for p in pages:
    lines=clean_lines(p)
    if not lines: continue
    m=re.match(r'^Question (\d+)$', lines[0])
    kind='q'
    if not m:
        m=re.match(r'^Answer (\d+)$', lines[0]); kind='a'
    if not m: continue
    n=int(m.group(1)); body=lines[1:]
    if kind=='q': questions[n]=body
    else: answers[n]=body

print('Q pages:', len(questions), 'A pages:', len(answers))

CHOICE_RE=re.compile(r'^([A-E])$')
def parse_question(lines):
    # find choice block: single-letter lines A.. in order
    idx=[i for i,l in enumerate(lines) if CHOICE_RE.match(l)]
    if not idx: return None
    letters=[lines[i] for i in idx]
    if letters!= [chr(ord('A')+k) for k in range(len(letters))]:
        return {'error':'choice letters not sequential: '+str(letters)}
    stem=join_wrapped(lines[:idx[0]])
    choices={}
    for j,i in enumerate(idx):
        end= idx[j+1] if j+1<len(idx) else len(lines)
        choices[lines[i]]=join_wrapped(lines[i+1:end]).replace('\n\n',' ')
    return {'scenario':stem,'choices':choices}

def parse_answer(lines):
    lines=[l for l in lines]
    while lines and not lines[0]: lines.pop(0)
    if not lines: return None
    m=re.match(r'^([A-E])\s+(.*)$', lines[0])
    if not m: return {'error':'answer first line unparsable: '+lines[0][:80]}
    letter=m.group(1); atext=m.group(2).strip()
    rest=join_wrapped(lines[1:])
    expl=(atext+'\n\n'+rest).strip() if rest else atext
    # explanation field convention (2024 set): rationale text only; but keep answer text? check later
    return {'letter':letter,'answerText':atext,'explanationFull':expl,'rationale':rest}

out={}; problems=[]
for n in range(1,101):
    q=parse_question(questions.get(n,[]))
    a=parse_answer(answers.get(n,[]))
    if not q or 'error' in q: problems.append((n,'Q',q)); continue
    if not a or 'error' in a: problems.append((n,'A',a)); continue
    # verify answer text matches choice text (normalized)
    norm=lambda s: re.sub(r'\s+',' ',s).strip().rstrip('.').lower()
    ct=q['choices'].get(a['letter'],'')
    match = norm(ct)==norm(a['answerText'])
    out[n]={'scenario':q['scenario'],'choices':q['choices'],'correctAnswer':a['letter'],
            'correctAnswerText':ct,'answerPageText':a['answerText'],'match':match,
            'rationale':a['rationale']}
    if not match: problems.append((n,'MATCH', (a['answerText'], ct)))
print('parsed:', len(out))
print('problems:', len(problems))
for p in problems[:15]: print(p)
json.dump(out, open('/tmp/aka2026.json','w'), ensure_ascii=False, indent=1)
from collections import Counter
print('choice counts:', Counter(len(v['choices']) for v in out.values()))
