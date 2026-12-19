import type { Question } from "@/types/question";

export const EXAM_ID_OFFSET = 100000;

let cache: Question[] = [];
let loaded = false;

export const getExamQuestions = (): Question[] => cache;
export const examsIsLoaded = (): boolean => loaded;

export async function loadExamQuestions(): Promise<void> {
  if (loaded) return;
  const mod = await import("@/data/exams.json");
  cache = (mod.default as unknown as Question[]).map((q) => ({ ...q, id: q.id + EXAM_ID_OFFSET }));
  loaded = true;
}
