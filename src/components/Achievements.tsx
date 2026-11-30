import { Lock, Target } from "lucide-react";
import Card from "./Card";
import { FONT_DISPLAY, FONT_MONO, type ThemeTokens } from "../theme";
import { MCQ_MILESTONES, MILESTONE_META, getAchievementState } from "../services/achievements";

interface Props {
  t: ThemeTokens;
  /** Lifetime MCQs answered (profile.totalMcqsSolved). */
  total: number;
  /** Milestone -> unlock timestamp, shown as the unlock date when present. */
  unlocked?: Record<string, number>;
  /** Smaller version for the homepage. */
  compact?: boolean;
}

const toneColor = (t: ThemeTokens, tone: string) => (tone === "teal" ? t.teal : tone === "purple" ? t.purple : tone === "gold" ? t.gold : t.green);

/** MCQ milestone badges (100 / 500 / 1000 / 5000) with a progress bar toward the next one. */
export default function Achievements({ t, total, unlocked, compact = false }: Props) {
  const state = getAchievementState(total);
  const nextMeta = state.next ? MILESTONE_META[state.next] : null;

  return (
    <Card t={t} className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: compact ? 17 : 20 }}>Achievements</h2>
          <p style={{ color: t.textMuted, fontSize: 13 }}>
            {state.next
              ? `${state.remaining.toLocaleString()} more MCQ${state.remaining === 1 ? "" : "s"} to unlock ${nextMeta?.title}`
              : "You've unlocked every achievement. Legendary!"}
          </p>
        </div>
        <div className="text-right">
          <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: compact ? 20 : 24 }}>{state.total.toLocaleString()}</div>
          <div style={{ fontSize: 11, color: t.textFaint }}>MCQs solved</div>
        </div>
      </div>

      {state.next && (
        <div>
          <div className="mb-1 flex items-center justify-between" style={{ fontSize: 11, color: t.textFaint }}>
            <span className="inline-flex items-center gap-1">
              <Target size={11} /> Next: {state.next.toLocaleString()}
            </span>
            <span style={{ fontFamily: FONT_MONO }}>{state.progressPct}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full" style={{ backgroundColor: t.surfaceAlt }}>
            <div className="h-full rounded-full transition-all" style={{ width: `${state.progressPct}%`, backgroundColor: t.teal }} />
          </div>
        </div>
      )}

      <div className="grid grid-cols-4 gap-2">
        {MCQ_MILESTONES.map((m) => {
          const meta = MILESTONE_META[m];
          const color = toneColor(t, meta.tone);
          const got = state.reached.includes(m);
          const when = unlocked?.[String(m)];
          return (
            <div
              key={m}
              className="flex flex-col items-center gap-1 rounded-2xl px-1 py-3 text-center"
              style={{
                backgroundColor: got ? `${color}22` : t.surfaceAlt,
                border: `1.5px solid ${got ? `${color}88` : t.border}`,
                opacity: got ? 1 : 0.6,
              }}
              title={got ? `${meta.title} unlocked` : `Solve ${m.toLocaleString()} MCQs to unlock`}
            >
              <span style={{ fontSize: compact ? 22 : 28, filter: got ? "none" : "grayscale(1)" }}>
                {got ? meta.emoji : <Lock size={compact ? 20 : 24} color={t.textFaint} />}
              </span>
              <span style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: compact ? 12 : 14 }}>{m.toLocaleString()}</span>
              <span style={{ fontSize: 10, fontWeight: 700, color: got ? color : t.textFaint }}>{meta.title}</span>
              {!compact && got && when && (
                <span style={{ fontSize: 9, color: t.textFaint }}>
                  {new Date(when).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
