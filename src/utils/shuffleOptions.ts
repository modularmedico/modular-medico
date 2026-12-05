import type { MCQ } from "../types";

/**
 * Option shuffling for every MCQ the student answers (practice, MCQ bank, mock tests,
 * test sessions, past papers...). The answer key (`correct`) is remapped so it always
 * keeps pointing at the same option text after the shuffle.
 */

/** Small seeded PRNG (mulberry32) so a shuffle can be reproduced, e.g. when resuming a paper. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fresh random seed for one attempt. */
export const newShuffleSeed = () => (Math.floor(Math.random() * 0xffffffff) >>> 0) || 1;

/**
 * Options such as "All of the above", "None of these" or "Both A and C" only make sense in
 * their original position, so a question containing one is left exactly as written.
 */
const POSITION_DEPENDENT_TEXT =
  /\b(all|none|neither|both|any)\s+(of\s+)?(the\s+)?(above|these|those|them|following)\b|\b(options?|choices?)\s+[a-e]\b|\babove\s+(are|is)\b/i;
// Letter combos like "A and C" / "B, D" (upper-case single letters only, to avoid matching normal words).
const POSITION_DEPENDENT_LETTERS = /\b[A-E]\s*(,|&|and|or|\+)\s*[A-E]\b/;

export function canShuffleOptions(options: string[]): boolean {
  if (!Array.isArray(options) || options.length < 2) return false;
  return !options.some((o) => POSITION_DEPENDENT_TEXT.test(String(o)) || POSITION_DEPENDENT_LETTERS.test(String(o)));
}

/** Returns a copy of the MCQ with its options in random order and `correct` remapped. */
export function shuffleMcq<T extends { options: string[]; correct: number }>(mcq: T, rng: () => number = Math.random): T {
  if (!canShuffleOptions(mcq.options) || mcq.correct < 0 || mcq.correct >= mcq.options.length) return mcq;
  const order = mcq.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { ...mcq, options: order.map((i) => mcq.options[i]), correct: order.indexOf(mcq.correct) };
}

/** Shuffles the options of every MCQ. Pass a seed to get the same result again. */
export function shuffleMcqs<T extends { options: string[]; correct: number }>(list: T[], seed?: number): T[] {
  const rng = seed === undefined ? Math.random : mulberry32(seed);
  return list.map((m) => shuffleMcq(m, rng));
}

/** Convenience for sessions: same MCQ list, options shuffled. */
export const shuffleSessionQuestions = (qs: MCQ[]): MCQ[] => shuffleMcqs(qs);
