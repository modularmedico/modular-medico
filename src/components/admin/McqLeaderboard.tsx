import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Crown, Loader2, Trophy } from "lucide-react";
import Card from "../Card";
import { FONT_DISPLAY, FONT_MONO, type ThemeTokens } from "../../theme";
import { MILESTONE_META, highestMilestone, subscribeMcqLeaderboard, type LeaderboardRow } from "../../services/achievements";

const MEDALS = ["🥇", "🥈", "🥉"];

/** Admin > MCQ Leaderboard: students ranked by how many MCQs they've solved in total. */
export default function McqLeaderboard({ t }: { t: ThemeTokens }) {
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(
    () =>
      subscribeMcqLeaderboard(
        (list) => {
          setRows(list);
          setLoading(false);
          setError(null);
        },
        (msg) => {
          setError(msg);
          setLoading(false);
        }
      ),
    []
  );

  const totalSolved = useMemo(() => rows.reduce((n, r) => n + r.totalMcqsSolved, 0), [rows]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Trophy size={20} color={t.gold} />
        <h2 style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 20 }}>MCQ Leaderboard</h2>
      </div>
      <p style={{ color: t.textMuted, fontSize: 13 }}>
        Top 100 students by total MCQs answered (skipped questions don't count). Updates live. Students who practised before this feature
        are added the next time they open their Profile.
      </p>

      {loading ? (
        <div className="flex items-center gap-2 py-8" style={{ color: t.textMuted }}>
          <Loader2 size={16} className="animate-spin" /> Loading leaderboard&hellip;
        </div>
      ) : error ? (
        <Card t={t} style={{ borderColor: t.red }} className="flex items-start gap-2">
          <AlertTriangle size={16} color={t.red} className="mt-0.5 shrink-0" />
          <span style={{ fontSize: 13 }}>Couldn't load the leaderboard: {error}</span>
        </Card>
      ) : rows.length === 0 ? (
        <Card t={t} className="py-10 text-center" >
          <span style={{ color: t.textMuted, fontSize: 14 }}>No MCQs solved yet. Rankings appear as students finish quizzes.</span>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Card t={t}>
              <div style={{ fontFamily: FONT_MONO, fontSize: 22, fontWeight: 700 }}>{rows.length}</div>
              <div style={{ fontSize: 11, color: t.textFaint }}>students ranked</div>
            </Card>
            <Card t={t}>
              <div style={{ fontFamily: FONT_MONO, fontSize: 22, fontWeight: 700 }}>{totalSolved.toLocaleString()}</div>
              <div style={{ fontSize: 11, color: t.textFaint }}>MCQs solved (listed students)</div>
            </Card>
            <Card t={t} className="col-span-2 sm:col-span-1">
              <div className="truncate" style={{ fontFamily: FONT_DISPLAY, fontSize: 18, fontWeight: 700 }}>{rows[0].displayName}</div>
              <div style={{ fontSize: 11, color: t.textFaint }}>current #1</div>
            </Card>
          </div>

          <Card t={t} className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left" style={{ fontSize: 13 }}>
                <thead>
                  <tr style={{ backgroundColor: t.surfaceAlt, color: t.textFaint, fontSize: 11, textTransform: "uppercase" }}>
                    <th className="px-4 py-3">Rank</th>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3 text-right">MCQs solved</th>
                    <th className="px-4 py-3">Badge</th>
                    <th className="px-4 py-3">Last solved</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => {
                    const top = highestMilestone(r.totalMcqsSolved);
                    return (
                      <tr key={r.uid} style={{ borderTop: `1px solid ${t.border}` }}>
                        <td className="px-4 py-3" style={{ fontFamily: FONT_MONO, fontWeight: 700 }}>
                          {i < 3 ? MEDALS[i] : `#${i + 1}`}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5" style={{ fontWeight: 700 }}>
                            {r.displayName}
                            {r.premium && <Crown size={12} color={t.gold} />}
                          </div>
                          <div style={{ color: t.textFaint, fontSize: 11 }}>{r.email}</div>
                        </td>
                        <td className="px-4 py-3 text-right" style={{ fontFamily: FONT_MONO, fontWeight: 700 }}>
                          {r.totalMcqsSolved.toLocaleString()}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          {top ? `${MILESTONE_META[top].emoji} ${MILESTONE_META[top].title}` : <span style={{ color: t.textFaint }}>-</span>}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3" style={{ color: t.textMuted }}>
                          {r.lastMcqAt ? new Date(r.lastMcqAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "-"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
