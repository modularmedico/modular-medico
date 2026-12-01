import { collection, doc, getDocs, query, where, writeBatch } from "firebase/firestore";
import { db } from "../firebase";
import type { MCQ, TestSessionQuestion } from "../types";

/**
 * Edit / remove an MCQ "right from the report".
 *
 * The same MCQ can live in several places:
 *   - the question bank          -> `questions` (one doc per MCQ)
 *   - Past Papers typed as MCQs  -> `past_papers.mcqs[]`
 *   - Test Series snapshots      -> `test_sessions.questions[]`
 *   - Mock Test snapshots        -> `mock_tests.questions[]`
 * Tests and mocks hold COPIES of bank questions, so fixing only the bank would leave the
 * mistake live inside every test. These helpers find every copy (matched by question text,
 * ignoring case/spacing - the same identity the bank uses) and change all of them together.
 */

export interface McqCopyCounts {
  bank: number;
  pastPapers: number;
  tests: number;
  mocks: number;
}

export const totalCopies = (c: McqCopyCounts) => c.bank + c.pastPapers + c.tests + c.mocks;

export const describeCopies = (c: McqCopyCounts): string => {
  const parts = [
    c.bank ? `${c.bank} in the question bank` : "",
    c.pastPapers ? `${c.pastPapers} in past papers` : "",
    c.tests ? `${c.tests} in test series` : "",
    c.mocks ? `${c.mocks} in mock tests` : "",
  ].filter(Boolean);
  return parts.join(", ");
};

const norm = (s: string) => (s || "").replace(/\s+/g, " ").trim().toLowerCase();

export type McqEdit = Pick<MCQ, "q" | "options" | "correct" | "explanation">;

type Hit =
  | { kind: "bank"; id: string }
  | { kind: "paper"; id: string; mcqs: PaperMcq[]; indexes: number[] }
  | { kind: "test" | "mock"; id: string; col: "test_sessions" | "mock_tests"; questions: TestSessionQuestion[]; indexes: number[] };

type PaperMcq = { q: string; options: string[]; correct: number; explanation?: string };

async function findCopies(originalQ: string, subjectId: string): Promise<Hit[]> {
  const target = norm(originalQ);
  const hits: Hit[] = [];

  // Bank: exact text first (cheap), then a subject-scoped scan in case the stored text differs only by spacing/case.
  const exact = await getDocs(query(collection(db, "questions"), where("q", "==", originalQ)));
  const seen = new Set<string>();
  exact.docs.forEach((d) => {
    seen.add(d.id);
    hits.push({ kind: "bank", id: d.id });
  });
  if (exact.empty && subjectId && subjectId !== "past-paper" && subjectId !== "custom") {
    const bySubject = await getDocs(query(collection(db, "questions"), where("subjectId", "==", subjectId)));
    bySubject.docs.forEach((d) => {
      if (!seen.has(d.id) && norm((d.data() as { q?: string }).q || "") === target) hits.push({ kind: "bank", id: d.id });
    });
  }

  const papers = await getDocs(collection(db, "past_papers"));
  papers.docs.forEach((d) => {
    const mcqs = ((d.data() as { mcqs?: PaperMcq[] }).mcqs ?? []) as PaperMcq[];
    const indexes = mcqs.map((m, i) => (norm(m.q) === target ? i : -1)).filter((i) => i >= 0);
    if (indexes.length) hits.push({ kind: "paper", id: d.id, mcqs, indexes });
  });

  for (const [col, kind] of [["test_sessions", "test"], ["mock_tests", "mock"]] as const) {
    const snap = await getDocs(collection(db, col));
    snap.docs.forEach((d) => {
      const questions = ((d.data() as { questions?: TestSessionQuestion[] }).questions ?? []) as TestSessionQuestion[];
      const indexes = questions.map((m, i) => (norm(m.q) === target ? i : -1)).filter((i) => i >= 0);
      if (indexes.length) hits.push({ kind, id: d.id, col, questions, indexes });
    });
  }
  return hits;
}

const countsOf = (hits: Hit[]): McqCopyCounts => ({
  bank: hits.filter((h) => h.kind === "bank").length,
  pastPapers: hits.filter((h) => h.kind === "paper").length,
  tests: hits.filter((h) => h.kind === "test").length,
  mocks: hits.filter((h) => h.kind === "mock").length,
});

/** How many copies of this MCQ exist (shown before the admin confirms). */
export async function countMcqCopies(originalQ: string, subjectId: string): Promise<McqCopyCounts> {
  return countsOf(await findCopies(originalQ, subjectId));
}

/** Validate an edit; returns an error message or null. */
export function validateMcqEdit(e: McqEdit): string | null {
  if (!e.q.trim()) return "The question can't be empty.";
  if (e.options.length < 2) return "Keep at least 2 options.";
  if (e.options.some((o) => !o.trim())) return "Fill in (or remove) every empty option.";
  if (e.correct < 0 || e.correct >= e.options.length) return "Pick which option is the correct one.";
  return null;
}

/** Apply the edit to every copy of the MCQ. */
export async function updateMcqEverywhere(original: MCQ, edited: McqEdit, subjectId: string): Promise<McqCopyCounts> {
  const hits = await findCopies(original.q, subjectId);
  const clean = {
    q: edited.q.trim(),
    options: edited.options.map((o) => o.trim()),
    correct: edited.correct,
    explanation: (edited.explanation || "").trim(),
  };
  const batch = writeBatch(db);
  for (const h of hits) {
    if (h.kind === "bank") {
      batch.update(doc(db, "questions", h.id), clean);
    } else if (h.kind === "paper") {
      const mcqs = h.mcqs.map((m, i) => (h.indexes.includes(i) ? { ...m, ...clean } : m));
      batch.update(doc(db, "past_papers", h.id), { mcqs });
    } else {
      const questions = h.questions.map((m, i) => (h.indexes.includes(i) ? { ...m, ...clean } : m));
      batch.update(doc(db, h.col, h.id), { questions });
    }
  }
  if (hits.length) await batch.commit();
  return countsOf(hits);
}

/** Remove the MCQ from every place it lives. */
export async function deleteMcqEverywhere(original: MCQ, subjectId: string): Promise<McqCopyCounts> {
  const hits = await findCopies(original.q, subjectId);
  const batch = writeBatch(db);
  for (const h of hits) {
    if (h.kind === "bank") {
      batch.delete(doc(db, "questions", h.id));
    } else if (h.kind === "paper") {
      batch.update(doc(db, "past_papers", h.id), { mcqs: h.mcqs.filter((_, i) => !h.indexes.includes(i)) });
    } else {
      batch.update(doc(db, h.col, h.id), { questions: h.questions.filter((_, i) => !h.indexes.includes(i)) });
    }
  }
  if (hits.length) await batch.commit();
  return countsOf(hits);
}
