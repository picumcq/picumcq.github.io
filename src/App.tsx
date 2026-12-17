import { useEffect, useMemo, useState } from "react";
import {
  Activity, BookOpen, Bookmark, Check, ChevronLeft, ChevronRight, Clock3,
  GraduationCap, HeartPulse, Home, Layers, Library, ListChecks, Moon, Play,
  RotateCcw, Search, Shuffle, Sun, Target, Trash2, Trophy, X,
} from "lucide-react";
import { questions as allQuestions } from "@/data/questions";
import { inlineClinicalData } from "@/lib/inline-clinical-data";
import type { ClinicalDataBlock, Question, QuestionFigure } from "@/types/question";
import { examGroups, type ExamGroup } from "./groups";

type Mode = "study" | "test";
type Tab = "today" | "library" | "sessions" | "more";
type AnswerState = "correct" | "incorrect" | "revealed" | "unkeyed";
interface Session {
  id: string; examId: string; examLabel: string; subCat: string; mode: Mode;
  random: boolean; questionIds: number[]; currentIndex: number;
  progress: Record<number, { selected: string; state: AnswerState }>;
  marked: number[]; status: "active" | "completed"; updatedAt: string;
}
const KEY = "picu_new_sessions_v1";
const byId = new Map(allQuestions.map((q) => [q.id, q]));
const shuffle = <T,>(a: T[]) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const asset = (src: string) => src.replace(/^\/?PICUMCQBANK\//, "").replace(/^\//, "./");
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);

function loadSessions(): Session[] {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}

export default function App() {
  const [tab, setTab] = useState<Tab>("today");
  const [sessions, setSessions] = useState<Session[]>(loadSessions);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [setup, setSetup] = useState<ExamGroup | null>(null);
  const [query, setQuery] = useState("");
  const [dark, setDark] = useState(() => localStorage.getItem("picu_theme") === "dark" ||
    (!localStorage.getItem("picu_theme") && matchMedia("(prefers-color-scheme: dark)").matches));

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    localStorage.setItem("picu_theme", dark ? "dark" : "light");
  }, [dark]);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(sessions)); }, [sessions]);

  const counts = useMemo(() => new Map(examGroups.map((g) => [g.id, allQuestions.filter(g.match).length])), []);
  const active = sessions.find((s) => s.id === activeId) || null;
  const stats = useMemo(() => {
    let answered = 0, correct = 0;
    const seen = new Set<number>();
    sessions.forEach((s) => Object.entries(s.progress).forEach(([id, p]) => {
      if (seen.has(+id)) return; seen.add(+id);
      if (p.state === "correct" || p.state === "incorrect") { answered++; if (p.state === "correct") correct++; }
    }));
    return { answered, correct, accuracy: pct(correct, answered) };
  }, [sessions]);

  const start = (group: ExamGroup, subCat: string, mode: Mode, random: boolean) => {
    let qs = allQuestions.filter(group.match);
    if (subCat !== "all") qs = qs.filter((q) => q.category === subCat);
    if (random) qs = shuffle(qs);
    const s: Session = {
      id: `s-${Date.now()}`, examId: group.id, examLabel: group.label, subCat, mode, random,
      questionIds: qs.map((q) => q.id), currentIndex: 0, progress: {}, marked: [],
      status: "active", updatedAt: new Date().toISOString(),
    };
    setSessions((prev) => [s, ...prev]); setActiveId(s.id); setSetup(null);
  };
  const patch = (id: string, p: Partial<Session>) =>
    setSessions((prev) => prev.map((s) => (s.id === id ? { ...s, ...p, updatedAt: new Date().toISOString() } : s)));

  if (active) return <Quiz session={active} patch={(p) => patch(active.id, p)} close={() => setActiveId(null)} />;

  const sections = [...new Set(examGroups.map((g) => g.section))];
  const filtered = examGroups.filter((g) => (g.label + g.description).toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="app">
      <main className="screen">
        {tab === "today" && (
          <>
            <header className="large-title">
              <p className="eyebrow">Pediatric Critical Care</p>
              <h1>Know what<br />comes next.</h1>
              <p className="subtitle">{allQuestions.length.toLocaleString()} questions · explanations · offline</p>
            </header>

            <section className="hero-card">
              <div className="hero-icon"><HeartPulse size={26} /></div>
              <div>
                <h2>{stats.answered ? "Keep the momentum" : "Start your review"}</h2>
                <p>{stats.answered ? `${stats.answered} answered · ${stats.accuracy}% accuracy` : "Pick a source and practice at your pace."}</p>
              </div>
              <button className="pill-btn" onClick={() => setTab("library")}><Play size={16} fill="currentColor" /> Practice</button>
            </section>

            <div className="stat-grid">
              <Stat icon={<Layers />} value={allQuestions.length.toLocaleString()} label="Questions" />
              <Stat icon={<Target />} value={`${stats.accuracy}%`} label="Accuracy" />
              <Stat icon={<ListChecks />} value={String(stats.answered)} label="Answered" />
            </div>

            {sessions.filter((s) => s.status === "active").length > 0 && (
              <>
                <h3 className="section-title">Continue</h3>
                <div className="grouped">
                  {sessions.filter((s) => s.status === "active").slice(0, 3).map((s) => (
                    <SessionRow key={s.id} s={s} onOpen={() => setActiveId(s.id)} />
                  ))}
                </div>
              </>
            )}

            <h3 className="section-title">Featured</h3>
            <div className="grouped">
              {["prep-2026", "mcckap-2023", "study-all"].map((id) => {
                const g = examGroups.find((x) => x.id === id)!;
                return <GroupRow key={id} g={g} count={counts.get(id) || 0} onOpen={() => setSetup(g)} />;
              })}
            </div>
          </>
        )}

        {tab === "library" && (
          <>
            <header className="large-title"><h1>Library</h1><p className="subtitle">Choose a source to review.</p></header>
            <label className="search"><Search size={18} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search sources" /></label>
            {sections.map((sec) => {
              const items = filtered.filter((g) => g.section === sec && (counts.get(g.id) || 0) > 0);
              if (!items.length) return null;
              return (
                <div key={sec}>
                  <h3 className="section-title">{sec}</h3>
                  <div className="grouped">{items.map((g) => <GroupRow key={g.id} g={g} count={counts.get(g.id) || 0} onOpen={() => setSetup(g)} />)}</div>
                </div>
              );
            })}
          </>
        )}

        {tab === "sessions" && (
          <>
            <header className="large-title"><h1>Sessions</h1><p className="subtitle">Saved on this device.</p></header>
            {sessions.length === 0
              ? <div className="empty"><Clock3 size={34} /><p>No sessions yet.<br />Start one from the Library.</p></div>
              : <div className="grouped">{sessions.map((s) => (
                  <SessionRow key={s.id} s={s} onOpen={() => setActiveId(s.id)}
                    onDelete={() => setSessions((p) => p.filter((x) => x.id !== s.id))} />
                ))}</div>}
          </>
        )}

        {tab === "more" && (
          <>
            <header className="large-title"><h1>More</h1></header>
            <div className="grouped">
              <button className="row" onClick={() => setDark(!dark)}>
                <span className="row-icon">{dark ? <Sun size={19} /> : <Moon size={19} />}</span>
                <span className="row-main"><strong>Appearance</strong><small>{dark ? "Dark" : "Light"}</small></span>
                <ChevronRight size={18} className="chev" />
              </button>
              <div className="row static">
                <span className="row-icon"><GraduationCap size={19} /></span>
                <span className="row-main"><strong>PICU MCQ Bank</strong><small>For education and exam preparation only — not medical advice.</small></span>
              </div>
              <div className="row static">
                <span className="row-icon"><Activity size={19} /></span>
                <span className="row-main"><strong>Privacy</strong><small>No accounts, no tracking. Progress stays on your device.</small></span>
              </div>
            </div>
            <p className="footnote">Suggestions or notes?<br /><a href="mailto:sajjad.alkadhem@gmail.com">sajjad.alkadhem@gmail.com</a></p>
          </>
        )}
      </main>

      <nav className="tabbar">
        {([["today", Home, "Today"], ["library", Library, "Library"], ["sessions", Clock3, "Sessions"], ["more", BookOpen, "More"]] as const).map(([id, Icon, label]) => (
          <button key={id} className={tab === id ? "active" : ""} onClick={() => setTab(id)}>
            <Icon size={24} strokeWidth={tab === id ? 2.4 : 1.9} /><span>{label}</span>
          </button>
        ))}
      </nav>

      {setup && <SetupSheet group={setup} close={() => setSetup(null)} start={start} />}
    </div>
  );
}

function Stat({ icon, value, label }: any) {
  return <div className="stat"><span className="stat-icon">{icon}</span><strong>{value}</strong><small>{label}</small></div>;
}
function GroupRow({ g, count, onOpen }: { g: ExamGroup; count: number; onOpen: () => void }) {
  return (
    <button className="row" onClick={onOpen}>
      <span className="row-icon"><BookOpen size={19} /></span>
      <span className="row-main"><strong>{g.label}</strong><small>{g.description}</small></span>
      <span className="count">{count.toLocaleString()}</span><ChevronRight size={18} className="chev" />
    </button>
  );
}
function SessionRow({ s, onOpen, onDelete }: { s: Session; onOpen: () => void; onDelete?: () => void }) {
  const done = Object.keys(s.progress).length;
  return (
    <div className="row-wrap">
      <button className="row grow" onClick={onOpen}>
        <span className="row-icon">{s.status === "completed" ? <Trophy size={19} /> : <Play size={19} />}</span>
        <span className="row-main">
          <strong>{s.examLabel}</strong>
          <small>{s.mode === "study" ? "Practice" : "Test"} · {done}/{s.questionIds.length} answered{s.status === "completed" ? " · Completed" : ""}</small>
          <span className="mini-bar"><i style={{ width: `${pct(done, s.questionIds.length)}%` }} /></span>
        </span>
        <ChevronRight size={18} className="chev" />
      </button>
      {onDelete && <button className="delete" aria-label="Delete session" onClick={onDelete}><Trash2 size={18} /></button>}
    </div>
  );
}

function SetupSheet({ group, close, start }: { group: ExamGroup; close: () => void; start: (g: ExamGroup, sub: string, m: Mode, r: boolean) => void }) {
  const [mode, setMode] = useState<Mode>("study");
  const [random, setRandom] = useState(false);
  const [subCat, setSubCat] = useState("all");
  const subs = useMemo(() => {
    if (!group.subCategoryPrefix) return [];
    return [...new Set(allQuestions.filter(group.match).map((q) => q.category))].sort();
  }, [group]);
  const count = allQuestions.filter(group.match).filter((q) => subCat === "all" || q.category === subCat).length;
  return (
    <div className="sheet-backdrop" onClick={close}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="grabber" />
        <h2>{group.label}</h2><p className="subtitle">{group.description}</p>
        <div className="segmented">
          <button className={mode === "study" ? "active" : ""} onClick={() => setMode("study")}>Practice</button>
          <button className={mode === "test" ? "active" : ""} onClick={() => setMode("test")}>Test</button>
        </div>
        <p className="hint">{mode === "study" ? "See the explanation after each answer." : "Answer first, review explanations as you go."}</p>
        <button className="toggle-row" onClick={() => setRandom(!random)}>
          <span><Shuffle size={18} /> Shuffle questions</span>
          <span className={`switch ${random ? "on" : ""}`}><i /></span>
        </button>
        {subs.length > 1 && (
          <div className="chips">
            <button className={subCat === "all" ? "active" : ""} onClick={() => setSubCat("all")}>All</button>
            {subs.map((s) => <button key={s} className={subCat === s ? "active" : ""} onClick={() => setSubCat(s)}>{s.replace(group.subCategoryPrefix!, "").replace(/^[\s\-–:]+/, "") || s}</button>)}
          </div>
        )}
        <button className="primary" disabled={!count} onClick={() => start(group, subCat, mode, random)}>
          Start · {count.toLocaleString()} questions
        </button>
        <button className="ghost" onClick={close}>Cancel</button>
      </div>
    </div>
  );
}

function Quiz({ session, patch, close }: { session: Session; patch: (p: Partial<Session>) => void; close: () => void }) {
  const questions = session.questionIds.map((id) => byId.get(id)).filter(Boolean) as Question[];
  const [index, setIndex] = useState(Math.min(session.currentIndex, Math.max(questions.length - 1, 0)));
  const [selected, setSelected] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [summary, setSummary] = useState(session.status === "completed");
  const [showGrid, setShowGrid] = useState(false);
  const q = questions[index];

  useEffect(() => {
    const saved = q ? session.progress[q.id] : undefined;
    setSelected(saved?.selected || null); setRevealed(!!saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  if (!q) return <div className="app"><main className="screen"><div className="empty">No questions in this session.</div></main></div>;

  const done = Object.keys(session.progress).length;
  const correct = Object.values(session.progress).filter((p) => p.state === "correct").length;
  const marked = session.marked.includes(q.id);

  const record = (sel: string, state: AnswerState) =>
    patch({ progress: { ...session.progress, [q.id]: { selected: sel, state } } });
  const submit = () => {
    if (!selected) return;
    record(selected, q.correctAnswer ? (selected === q.correctAnswer ? "correct" : "incorrect") : "unkeyed");
    setRevealed(true);
  };
  const reveal = () => {
    if (q.correctAnswer) { setSelected(q.correctAnswer); record(q.correctAnswer, "revealed"); }
    else record(selected || "", "unkeyed");
    setRevealed(true);
  };
  const go = (i: number) => { setIndex(i); patch({ currentIndex: i }); setShowGrid(false); };
  const next = () => {
    if (index + 1 >= questions.length) { patch({ status: "completed", currentIndex: index }); setSummary(true); }
    else go(index + 1);
  };

  if (summary) {
    const wrong = Object.values(session.progress).filter((p) => p.state === "incorrect").length;
    return (
      <div className="app"><main className="screen summary">
        <div className="trophy"><Trophy size={40} /></div>
        <h1>Session complete</h1>
        <p className="subtitle">{session.examLabel}</p>
        <div className="stat-grid">
          <Stat icon={<Check />} value={String(correct)} label="Correct" />
          <Stat icon={<X />} value={String(wrong)} label="Incorrect" />
          <Stat icon={<Target />} value={`${pct(correct, correct + wrong)}%`} label="Score" />
        </div>
        <button className="primary" onClick={() => { patch({ progress: {}, currentIndex: 0, status: "active" }); setSummary(false); setIndex(0); }}>
          <RotateCcw size={17} /> Restart session
        </button>
        <button className="ghost" onClick={close}>Done</button>
      </main></div>
    );
  }

  const figures: QuestionFigure[] = [
    ...(q.visuals?.question || []),
    ...(q.images || []).map((src, i) => ({ src, label: `Figure ${i + 1}`, caption: "" })),
  ];
  const explanationFigures = q.visuals?.explanation || [];
  const clinical = q.clinicalData?.length ? q.clinicalData : (inlineClinicalData as any)[q.id] || [];

  return (
    <div className="app quiz">
      <header className="quiz-nav">
        <button className="icon-btn" onClick={close} aria-label="Close"><X size={20} /></button>
        <button className="quiz-title" onClick={() => setShowGrid(true)}>
          <strong>{session.examLabel}</strong><small>{index + 1} of {questions.length} · {done} answered</small>
        </button>
        <button className={`icon-btn ${marked ? "marked" : ""}`} aria-label="Mark question"
          onClick={() => patch({ marked: marked ? session.marked.filter((id) => id !== q.id) : [...session.marked, q.id] })}>
          <Bookmark size={20} fill={marked ? "currentColor" : "none"} />
        </button>
      </header>
      <div className="progress"><i style={{ width: `${pct(index + 1, questions.length)}%` }} /></div>

      <main className="screen quiz-screen" key={q.id}>
        <p className="eyebrow">{q.category}{q.source ? ` · ${q.source}` : ""}</p>
        <h2 className="q-title">{q.title}</h2>
        <p className="scenario">{q.displayScenario || q.scenario}</p>
        {clinical.map((b: ClinicalDataBlock, i: number) => <DataTable key={i} block={b} />)}
        <Figures figures={figures} />

        <div className="choices">
          {Object.entries(q.choices).map(([letter, text]) => {
            const isCorrect = revealed && q.correctAnswer === letter;
            const isWrong = revealed && selected === letter && q.correctAnswer && q.correctAnswer !== letter;
            return (
              <button key={letter} disabled={revealed}
                className={`choice ${selected === letter ? "selected" : ""} ${isCorrect ? "correct" : ""} ${isWrong ? "wrong" : ""}`}
                onClick={() => setSelected(letter)}>
                <span className="letter">{isCorrect ? <Check size={16} /> : isWrong ? <X size={16} /> : letter}</span>
                <span>{text}</span>
              </button>
            );
          })}
        </div>

        {revealed && (
          <section className="explanation">
            <h3>{q.correctAnswer ? `Answer ${q.correctAnswer}${q.correctAnswerText ? ` — ${q.correctAnswerText}` : ""}` : "No keyed answer"}</h3>
            {q.explanation && <p>{q.explanation}</p>}
            {(q.explanationData || []).map((b, i) => <DataTable key={i} block={b} />)}
            <Figures figures={explanationFigures} />
            {!!q.references?.length && <><h4>References</h4><ul>{q.references.map((r, i) => <li key={i}>{r}</li>)}</ul></>}
            {!!q.sourceNotes?.length && <><h4>Source notes</h4><ul>{q.sourceNotes.map((r, i) => <li key={i}>{r}</li>)}</ul></>}
          </section>
        )}
      </main>

      <footer className="quiz-footer">
        <button className="icon-btn" disabled={index === 0} onClick={() => go(index - 1)} aria-label="Previous"><ChevronLeft size={22} /></button>
        {!revealed ? (
          <>
            <button className="secondary" onClick={reveal}>Reveal</button>
            <button className="primary grow" disabled={!selected} onClick={submit}>Check answer</button>
          </>
        ) : (
          <button className="primary grow" onClick={next}>{index + 1 >= questions.length ? "Finish" : "Next question"} <ChevronRight size={18} /></button>
        )}
      </footer>

      {showGrid && (
        <div className="sheet-backdrop" onClick={() => setShowGrid(false)}>
          <div className="sheet tall" onClick={(e) => e.stopPropagation()}>
            <div className="grabber" /><h2>Questions</h2>
            <div className="grid-nums">
              {questions.map((qq, i) => {
                const p = session.progress[qq.id];
                return <button key={qq.id} className={`${i === index ? "current" : ""} ${p?.state || ""} ${session.marked.includes(qq.id) ? "marked" : ""}`} onClick={() => go(i)}>{i + 1}</button>;
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Figures({ figures }: { figures: QuestionFigure[] }) {
  if (!figures.length) return null;
  return (
    <div className="figures">
      {figures.map((f, i) => (
        <figure key={i}><img src={asset(f.src)} alt={f.label} loading="lazy" />
          {(f.label || f.caption) && <figcaption>{f.label}{f.caption ? ` — ${f.caption}` : ""}</figcaption>}
        </figure>
      ))}
    </div>
  );
}
function DataTable({ block }: { block: ClinicalDataBlock }) {
  return (
    <div className="data-table">
      <h4>{block.title}</h4>
      <div className="table-scroll"><table>
        {block.columns && <thead><tr>{block.columns.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>}
        <tbody>{block.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      </table></div>
    </div>
  );
}
