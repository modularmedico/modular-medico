import { collection, deleteDoc, doc, onSnapshot, query, setDoc, updateDoc, where } from "firebase/firestore";
import { db } from "../firebase";
import { mcqKey } from "../utils/mcqKey";
import type { MCQ, McqReportDoc, McqReportReason, McqReportStatus, ReportableMcq } from "../types";

/**
 * "Report this MCQ as wrong". Students create (once per MCQ, enforced by the doc id + rules);
 * only admins can read, resolve/dismiss and delete (Admin > MCQ Reports).
 */
const COL = "mcq_reports";
export const MAX_REPORT_NOTE_CHARS = 500;

export const REPORT_REASONS: { id: McqReportReason; label: string }[] = [
  { id: "wrong_answer", label: "Key is wrong" },
  { id: "wrong_statement", label: "Statement is wrong" },
  { id: "wrong_explanation", label: "Explanation is wrong" },
  { id: "out_of_syllabus", label: "Out of syllabus" },
  { id: "typo_unclear", label: "Typo or unclear wording" },
  { id: "other", label: "Something else" },
];
export const REASON_LABEL: Record<McqReportReason, string> = {
  wrong_answer: "Key is wrong",
  wrong_statement: "Statement wrong",
  wrong_explanation: "Wrong explanation",
  out_of_syllabus: "Out of syllabus",
  typo_unclear: "Typo / unclear",
  other: "Other",
};

export interface ReportContext {
  subjectId: string;
  moduleName: string;
  block: number;
  setTitle?: string;
}

export class AlreadyReportedError extends Error {
  constructor() {
    super("You've already reported this question. Thanks - we're looking into it.");
  }
}

export async function submitMcqReport(input: {
  uid: string;
  displayName: string;
  question: ReportableMcq;
  reason: McqReportReason;
  note: string;
  context: ReportContext;
}): Promise<void> {
  const key = mcqKey(input.question);
  const ref = doc(db, COL, `${input.uid}_${key}`);
  try {
    await setDoc(ref, {
      uid: input.uid,
      displayName: (input.displayName || "Student").trim().slice(0, 60),
      mcqKey: key,
      question: {
        q: input.question.q,
        options: input.question.options,
        correct: input.question.correct,
        explanation: input.question.explanation || "",
      },
      reason: input.reason,
      note: input.note.trim().slice(0, MAX_REPORT_NOTE_CHARS),
      context: {
        subjectId: input.context.subjectId || "",
        moduleName: (input.context.moduleName || "").slice(0, 160),
        block: input.context.block ?? 0,
        setTitle: (input.context.setTitle || "").slice(0, 160),
      },
      status: "open",
      createdAt: Date.now(),
      resolvedAt: null,
    });
  } catch (e) {
    // A second report of the same MCQ by the same student would be an update, which the rules deny.
    if ((e as { code?: string })?.code === "permission-denied") throw new AlreadyReportedError();
    throw e;
  }
}

const fromSnap = (d: { id: string; data: () => unknown }): McqReportDoc => {
  const x = d.data() as Partial<McqReportDoc>;
  return {
    id: d.id,
    uid: x.uid || "",
    displayName: x.displayName || "Student",
    mcqKey: x.mcqKey || "",
    question: x.question || { q: "", options: [], correct: 0, explanation: "" },
    reason: (x.reason as McqReportReason) || "other",
    note: x.note || "",
    context: { subjectId: "", moduleName: "", block: 0, setTitle: "", ...(x.context || {}) },
    status: (x.status as McqReportStatus) || "open",
    createdAt: x.createdAt || 0,
    resolvedAt: x.resolvedAt ?? null,
  };
};

/** Admin: every report, newest first. */
export function subscribeAllMcqReports(cb: (list: McqReportDoc[]) => void, onError?: (msg: string) => void) {
  return onSnapshot(
    collection(db, COL),
    (snap) => cb(snap.docs.map(fromSnap).sort((a, b) => b.createdAt - a.createdAt)),
    (err) => {
      console.warn("Firestore mcq_reports error:", err.message);
      onError?.(err.message);
      cb([]);
    }
  );
}

/** Admin: number of reports still waiting, for the tab badge. */
export function subscribeOpenMcqReportCount(cb: (n: number) => void) {
  return onSnapshot(
    query(collection(db, COL), where("status", "==", "open")),
    (snap) => cb(snap.size),
    () => cb(0)
  );
}

export async function setMcqReportStatus(id: string, status: McqReportStatus): Promise<void> {
  await updateDoc(doc(db, COL, id), { status, resolvedAt: status === "open" ? null : Date.now() });
}

/** Admin: keep the report's snapshot in sync after the MCQ itself was edited. */
export async function updateReportQuestion(id: string, question: MCQ): Promise<void> {
  await updateDoc(doc(db, COL, id), {
    question: {
      q: question.q,
      options: question.options,
      correct: question.correct,
      explanation: question.explanation || "",
    },
  });
}

export async function deleteMcqReport(id: string): Promise<void> {
  await deleteDoc(doc(db, COL, id));
}
