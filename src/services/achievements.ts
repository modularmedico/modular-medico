import { collection, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "../firebase";
import type { UserProfile } from "../types";

/** MCQ-count milestones. Add a number here and it shows up everywhere (Home, Profile, rules need no change). */
export const MCQ_MILESTONES = [100, 500, 1000, 5000] as const;

export interface MilestoneMeta {
  count: number;
  title: string;
  emoji: string;
  /** Theme token to colour it with (see theme.ts). */
  tone: "teal" | "purple" | "gold" | "green";
}

export const MILESTONE_META: Record<number, MilestoneMeta> = {
  100: { count: 100, title: "Warm-up", emoji: "🥉", tone: "teal" },
  500: { count: 500, title: "Dedicated", emoji: "🥈", tone: "purple" },
  1000: { count: 1000, title: "Scholar", emoji: "🥇", tone: "gold" },
  5000: { count: 5000, title: "Legend", emoji: "🏆", tone: "green" },
};

/** Milestones the given total has reached that aren't recorded as unlocked yet. */
export function newlyUnlocked(total: number, unlocked: Record<string, number> | undefined | null): number[] {
  return MCQ_MILESTONES.filter((m) => total >= m && !unlocked?.[String(m)]);
}

export interface AchievementState {
  total: number;
  /** Milestones reached (by count, regardless of whether the unlock timestamp was stored yet). */
  reached: number[];
  next: number | null;
  /** 0-100 progress from the previous milestone (or 0) to `next`; 100 when everything is unlocked. */
  progressPct: number;
  remaining: number;
}

export function getAchievementState(total: number | undefined | null): AchievementState {
  const n = Math.max(0, total ?? 0);
  const reached = MCQ_MILESTONES.filter((m) => n >= m) as number[];
  const next = (MCQ_MILESTONES.find((m) => n < m) as number | undefined) ?? null;
  if (next === null) return { total: n, reached, next, progressPct: 100, remaining: 0 };
  const prev = reached.length ? reached[reached.length - 1] : 0;
  return { total: n, reached, next, progressPct: Math.round(((n - prev) / (next - prev)) * 100), remaining: next - n };
}

export function highestMilestone(total: number | undefined | null): number | null {
  const r = getAchievementState(total).reached;
  return r.length ? r[r.length - 1] : null;
}

export interface LeaderboardRow {
  uid: string;
  displayName: string;
  email: string;
  totalMcqsSolved: number;
  lastMcqAt: number | null;
  premium: boolean;
}

/** Admin only (the users collection can only be listed by admins). Top `max` students by MCQs solved. */
export function subscribeMcqLeaderboard(
  cb: (rows: LeaderboardRow[]) => void,
  onError?: (msg: string) => void,
  max = 100
) {
  const q = query(collection(db, "users"), orderBy("totalMcqsSolved", "desc"), limit(max));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs
        .map((d) => {
          const u = d.data() as Partial<UserProfile>;
          return {
            uid: d.id,
            displayName: u.displayName || "Student",
            email: u.email || "",
            totalMcqsSolved: u.totalMcqsSolved ?? 0,
            lastMcqAt: u.lastMcqAt ?? null,
            premium: !!u.premium,
          } as LeaderboardRow;
        })
        .filter((r) => r.totalMcqsSolved > 0)
        // Same total -> whoever reached it first (earlier last-solved time) ranks higher.
        .sort((a, b) => b.totalMcqsSolved - a.totalMcqsSolved || (a.lastMcqAt ?? 0) - (b.lastMcqAt ?? 0));
      cb(rows);
    },
    (err) => {
      console.warn("Firestore subscribeMcqLeaderboard error:", err.message);
      onError?.(err.message);
    }
  );
}
