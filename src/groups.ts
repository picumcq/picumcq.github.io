import type { Question } from "@/types/question";

export interface ExamGroup {
  id: string; label: string; description: string; section: string;
  match: (q: Question) => boolean; subCategoryPrefix?: string; pool?: "main" | "exams";
}

const prep = [2019, 2020, 2021].map((y) => ({
  id: `prep-picu-${y}`, label: `PREP PICU ${y}`, description: `Monthly cases Jan–Dec ${y}`, section: "PREP",
  match: (q: Question) => q.category.startsWith(`PREP PICU ${y}`), subCategoryPrefix: `PREP PICU ${y}`,
}));
const prepIcu = [2022, 2023, 2024].map((y) => ({
  id: `prep-icu-${y}`, label: `PREP ICU ${y}`, description: `Monthly cases Jan–Dec ${y}`, section: "PREP",
  match: (q: Question) => q.category.startsWith(`PREP ICU ${y}`), subCategoryPrefix: `PREP ICU ${y}`,
}));

export const examGroups: ExamGroup[] = [
  ...prep, ...prepIcu,
  { id: "prep-2025", label: "PREP 2025", description: "Monthly cases Jan–Dec 2025", section: "PREP", match: (q) => q.category === "PREP 2025" },
  { id: "prep-2026", label: "PREP 2026", description: "Blocks 1–3 with PREP pearls, critiques, figures and tables", section: "PREP", match: (q) => q.category.startsWith("PREP 2026"), subCategoryPrefix: "PREP 2026" },
  { id: "mcckap-2022", label: "PMCCKAP 2022", description: "All available questions from the scan with marked answers", section: "MCCKAP", match: (q) => q.source === "Pediatric Multidisciplinary Critical Care Knowledge Assessment Program 2022" },
  { id: "mcckap-2023", label: "MCCKAP 2023", description: "All 200 source questions with available explanations and figures", section: "MCCKAP", match: (q) => q.source === "Pediatric Multidisciplinary Critical Care Knowledge Assessment Program 2023" },
  { id: "pcckmp-2020", label: "PCCKMP 2020", description: "Complete exam with 200 keyed questions and explanations", section: "PCCKMP Archive", match: (q) => q.source === "PCCKMP 2020" },
  { id: "pcckmp-2019", label: "PCCKMP 2019", description: "Archived exam with available figures and answers", section: "PCCKMP Archive", match: (q) => q.source === "PCCKMP 2019" },
  { id: "pcckmp-2017", label: "PCCKMP 2017", description: "Archived exam with available figures and answers", section: "PCCKMP Archive", match: (q) => q.source === "PCCKMP 2017" },
  { id: "sccm-book", label: "SCCM Self-Assessment", description: "243 questions across 11 chapters (Dalton et al., 2010)", section: "Books & Reviews", match: (q) => q.category.startsWith("SCCM Self-Assessment"), subCategoryPrefix: "SCCM Self-Assessment" },
  { id: "self-assessment-2024", label: "Self Assessment 2024", description: "100 questions with complete source commentaries", section: "Books & Reviews", match: (q) => q.source === "Advanced Knowledge Assessment in Pediatric Critical Care 2024" },
  { id: "self-assessment-2026", label: "Self Assessment 2026", description: "100 questions with complete source commentaries", section: "Books & Reviews", match: (q) => q.source === "Advanced Knowledge Assessment in Pediatric Critical Care 2026" },
  { id: "zimmerman-book", label: "Zimmerman MCQs", description: "716 questions across 112 chapters", section: "Books & Reviews", match: (q) => q.category.startsWith("Zimmerman MCQs"), subCategoryPrefix: "Zimmerman MCQs" },
  { id: "studyguide-book", label: "Study Guide", description: "433 questions across 51 chapters", section: "Books & Reviews", match: (q) => q.category.startsWith("Study Guide"), subCategoryPrefix: "Study Guide" },
  { id: "picumcq-book", label: "PICU MCQ Review", description: "Complete question set with explanations and figures", section: "Books & Reviews", match: (q) => q.category === "PICU MCQ Review" },
  { id: "critical-thinking-quiz", label: "PICU Critical Thinking Quiz", description: "342 questions in 31 quiz sets with cases, figures and tables", section: "Books & Reviews", match: (q) => q.source === "PICU Critical Thinking Quiz", subCategoryPrefix: "PICU Critical Thinking Quiz" },
  { id: "passmachine-pediatrics", label: "American Physician Institute 2012–2020", description: "283 source items across 31 chapters", section: "Books & Reviews", match: (q) => q.category.startsWith("American Physician Institute 2012-2020"), subCategoryPrefix: "American Physician Institute 2012-2020" },
  { id: "study-prep", label: "Study All PREP", description: "All PREP questions combined (2019–2026)", section: "Collections", match: (q) => q.category.startsWith("PREP") },
  { id: "study-all", label: "Study Everything", description: "All questions from all sources combined", section: "Collections", match: () => true },
];

/* ---------- Old Exams (native, merged from PICU Exams) ---------- */
const finals = [2026, 2025, 2024, 2023, 2022, 2021, 2020, 2018, 2017];
const promos = [2026, 2025, 2024, 2023, 2022, 2021, 2019, 2018];
export const oldExamGroups: ExamGroup[] = [
  { id: "master-2017-2026", label: "Master 2017–2026",
    description: "All old MCQs in one file — every repeat merged, asked once",
    section: "Master", pool: "exams",
    match: (q: Question) => q.category === "Master 2017–2026" },
  ...finals.map((y) => ({
    id: `final-${y}`, label: `PICU Final ${y}`,
    description: `Old final exam questions, as recalled (${y})`,
    section: "Final Exams", pool: "exams" as const,
    match: (q: Question) => q.category === `PICU Final ${y}`,
  })),
  ...promos.map((y) => ({
    id: `promotion-${y}`, label: `PICU Promotion ${y}`,
    description: `Old promotion exam questions, as recalled (${y})`,
    section: "Promotion Exams", pool: "exams" as const,
    match: (q: Question) => q.category === `PICU Promotion ${y}`,
  })),
  { id: "old-all-finals", label: "All Final Exams", description: "Every final exam year combined", section: "Collections", pool: "exams",
    match: (q) => q.category.startsWith("PICU Final") },
  { id: "old-all-promos", label: "All Promotion Exams", description: "Every promotion exam year combined", section: "Collections", pool: "exams",
    match: (q) => q.category.startsWith("PICU Promotion") },
  { id: "old-study-all", label: "Study Everything", description: "All old exam questions combined, year by year", section: "Collections", pool: "exams",
    match: (q) => q.category !== "Master 2017–2026" },
];
