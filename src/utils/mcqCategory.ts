import { SUBJECT_META } from "../data/subjects";

export const PAST_PAPER_CATEGORY = "past-paper";
export const UNCATEGORIZED = "uncategorized";

/** Subject ids that mean "a mix of subjects" rather than a real category. */
const MIXED_IDS = new Set(["", "all", "search", "custom", "mixed"]);

/** The category an MCQ is filed under on the Saved page: its subject, Past Papers, or Uncategorized. */
export function categoryOf(subjectId: string | undefined | null): { id: string; label: string } {
  const id = (subjectId || "").trim();
  if (id === PAST_PAPER_CATEGORY) return { id, label: "Past Papers" };
  if (MIXED_IDS.has(id)) return { id: UNCATEGORIZED, label: "Uncategorized" };
  const meta = SUBJECT_META[id as keyof typeof SUBJECT_META];
  return { id, label: meta?.label || id };
}
