import { collection, doc, increment, limit, onSnapshot, orderBy, query, setDoc, writeBatch, type Unsubscribe } from "firebase/firestore";
import { db } from "../firebase";
import { mcqKey } from "../utils/mcqKey";

/**
 * MCQ activity analytics (admin > Analytics).
 *
 * Two small, increment-only collections - no raw event log, so reads stay cheap:
 *  - mcq_stats/{mcqKey}        -> { q, subjectId, moduleName, block, attempts, correct, lastAt }
 *                                 which MCQs are solved the most / which ones students get wrong.
 *  - mcq_activity_daily/{date} -> { date, total, correct, hours: {"0".."23"}, subjects: {id: n} }
 *                                 WHEN MCQs are solved (hour of day, day of week, per day).
 * Dates and hours use Pakistan time (UTC+5) so "peak hour" matches when students actually study.
 * Recording is best-effort and never blocks or breaks a quiz.
 */

const PKT_OFFSET_MS = 5 * 60 * 60 * 1000;
const pkt = (ms = Date.now()) => new Date(ms + PKT_OFFSET_MS);
export const pktDateKey = (ms = Date.now()) => pkt(ms).toISOString().slice(0, 10);
const pktHour = (ms = Date.now()) => pkt(ms).getUTCHours();

export interface SolvedMcq {
  q: string;
  options: string[];
  /** true / false if the student answered; skipped MCQs are not recorded. */
  isCorrect: boolean;
}

export interface SolvedContext {
  subjectId: string;
  moduleName: string;
  block: number;
}

/** Record MCQs a student just answered. Safe to call without awaiting. */
export async function recordMcqsSolved(items: SolvedMcq[], ctx: SolvedContext): Promise<void> {
  if (items.length === 0) return;
  try {
    const now = Date.now();
    const correct = items.filter((i) => i.isCorrect).length;

    // One doc per MCQ (a quiz can contain the same MCQ twice via spaced repetition -> merge those first).
    const perKey = new Map<string, { q: string; attempts: number; correct: number }>();
    for (const it of items) {
      const k = mcqKey(it);
      const row = perKey.get(k) ?? { q: it.q, attempts: 0, correct: 0 };
      row.attempts += 1;
      if (it.isCorrect) row.correct += 1;
      perKey.set(k, row);
    }

    const entries = [...perKey.entries()];
    for (let i = 0; i < entries.length; i += 200) {
      const batch = writeBatch(db);
      entries.slice(i, i + 200).forEach(([k, row]) => {
        batch.set(
          doc(db, "mcq_stats", k),
          {
            q: row.q.replace(/\s+/g, " ").trim().slice(0, 300),
            subjectId: ctx.subjectId || "",
            moduleName: (ctx.moduleName || "").slice(0, 160),
            block: ctx.block ?? 0,
            attempts: increment(row.attempts),
            correct: increment(row.correct),
            lastAt: now,
          },
          { merge: true }
        );
      });
      await batch.commit();
    }

    await setDoc(
      doc(db, "mcq_activity_daily", pktDateKey(now)),
      {
        date: pktDateKey(now),
        total: increment(items.length),
        correct: increment(correct),
        hours: { [String(pktHour(now))]: increment(items.length) },
        subjects: { [ctx.subjectId || "other"]: increment(items.length) },
      },
      { merge: true }
    );
  } catch (e) {
    console.warn("MCQ activity tracking failed (non-critical):", e);
  }
}

/* ------------------------------- admin reads ------------------------------- */

export interface McqDayStat {
  date: string; // YYYY-MM-DD (PKT)
  total: number;
  correct: number;
  hours: Record<string, number>;
  subjects: Record<string, number>;
}

export function subscribeMcqDaily(days: number, cb: (rows: McqDayStat[]) => void, onError?: (msg: string) => void): Unsubscribe {
  return onSnapshot(
    query(collection(db, "mcq_activity_daily"), orderBy("date", "desc"), limit(days)),
    (snap) => {
      const rows = snap.docs.map((d) => {
        const x = d.data() as Partial<McqDayStat>;
        return { date: x.date || d.id, total: x.total || 0, correct: x.correct || 0, hours: x.hours || {}, subjects: x.subjects || {} };
      });
      rows.sort((a, b) => a.date.localeCompare(b.date));
      cb(rows);
    },
    (err) => {
      console.warn("Firestore mcq_activity_daily error:", err.message);
      onError?.(err.message);
      cb([]);
    }
  );
}

export interface McqStat {
  key: string;
  q: string;
  subjectId: string;
  moduleName: string;
  block: number;
  attempts: number;
  correct: number;
  lastAt: number;
}

/** The 100 most-attempted MCQs. */
export function subscribeTopMcqs(cb: (rows: McqStat[]) => void, onError?: (msg: string) => void): Unsubscribe {
  return onSnapshot(
    query(collection(db, "mcq_stats"), orderBy("attempts", "desc"), limit(100)),
    (snap) =>
      cb(
        snap.docs.map((d) => {
          const x = d.data() as Partial<McqStat>;
          return {
            key: d.id,
            q: x.q || "",
            subjectId: x.subjectId || "",
            moduleName: x.moduleName || "",
            block: x.block || 0,
            attempts: x.attempts || 0,
            correct: x.correct || 0,
            lastAt: x.lastAt || 0,
          };
        })
      ),
    (err) => {
      console.warn("Firestore mcq_stats error:", err.message);
      onError?.(err.message);
      cb([]);
    }
  );
}
