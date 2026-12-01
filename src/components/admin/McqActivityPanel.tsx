import { useEffect, useMemo, useState } from "react";
import { Activity, AlertTriangle, Clock, Flame, Target } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Card from "../Card";
import Spinner from "../Spinner";
import { FONT_DISPLAY, FONT_MONO, type ThemeTokens } from "../../theme";
import { SUBJECT_META } from "../../data/subjects";
import { pktDateKey, subscribeMcqDaily, subscribeTopMcqs, type McqDayStat, type McqStat } from "../../services/mcqAnalytics";

const DAYS = 30;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const hourLabel = (h: number) => `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? "am" : "pm"}`;
const subjectLabel = (id: string) =>
  id === "past-paper" ? "Past papers" : SUBJECT_META[id as keyof typeof SUBJECT_META]?.label ?? (id && id !== "other" ? id : "Other");
const pct = (c: number, a: number) => (a > 0 ? Math.round((c / a) * 100) : 0);

/** Admin > Analytics: when MCQs are being solved, and which MCQs are solved the most / missed the most. */
export default function McqActivityPanel({ t }: { t: ThemeTokens }) {
  const [days, setDays] = useState<McqDayStat[] | null>(null);
  const [top, setTop] = useState<McqStat[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const a = subscribeMcqDaily(DAYS, setDays, setError);
    const b = subscribeTopMcqs(setTop, setError);
    return () => {
      a();
      b();
    };
  }, []);

  const view = useMemo(() => {
    const rows = days ?? [];
    const today = pktDateKey();
    const total = rows.reduce((n, r) => n + r.total, 0);
    const correct = rows.reduce((n, r) => n + r.correct, 0);
    const todayTotal = rows.find((r) => r.date === today)?.total ?? 0;
    const last7 = rows.slice(-7).reduce((n, r) => n + r.total, 0);

    const hours = Array.from({ length: 24 }, (_, h) => ({
      hour: h,
      label: hourLabel(h),
      count: rows.reduce((n, r) => n + (r.hours[String(h)] || 0), 0),
    }));
    const peak = hours.reduce((best, h) => (h.count > best.count ? h : best), hours[0]);

    const weekday = WEEKDAYS.map((label, i) => ({
      label,
      count: rows.reduce((n, r) => n + (new Date(`${r.date}T00:00:00Z`).getUTCDay() === i ? r.total : 0), 0),
    }));
    const busiestDay = weekday.reduce((best, d) => (d.count > best.count ? d : best), weekday[0]);

    const subjMap = new Map<string, number>();
    rows.forEach((r) => Object.entries(r.subjects).forEach(([k, v]) => subjMap.set(k, (subjMap.get(k) || 0) + v)));
    const subjects = [...subjMap.entries()].map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count).slice(0, 8);

    return { rows, total, accuracy: pct(correct, total), todayTotal, last7, hours, peak, weekday, busiestDay, subjects };
  }, [days]);

  const mostSolved = (top ?? []).slice(0, 20);
  const hardest = useMemo(
    () =>
      (top ?? [])
        .filter((m) => m.attempts >= 5)
        .map((m) => ({ ...m, acc: pct(m.correct, m.attempts) }))
        .sort((a, b) => a.acc - b.acc || b.attempts - a.attempts)
        .slice(0, 10),
    [top]
  );

  const tip = { backgroundColor: t.surface, border: `1.5px solid ${t.border}`, borderRadius: 10, fontSize: 12 };
  const axis = { fontSize: 11, fill: t.textFaint };
  const stat = (label: string, value: string, icon: React.ReactNode) => (
    <div className="rounded-2xl p-3" style={{ backgroundColor: t.surfaceAlt }}>
      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
        {icon} {label}
      </div>
      <div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 24, marginTop: 4 }}>{value}</div>
    </div>
  );

  const mcqTable = (rows: (McqStat & { acc?: number })[], emptyMsg: string) =>
    rows.length === 0 ? (
      <p className="mt-3 text-sm" style={{ color: t.textFaint }}>{emptyMsg}</p>
    ) : (
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-xs" style={{ minWidth: 520 }}>
          <thead>
            <tr style={{ color: t.textFaint }}>
              <th className="py-2 pr-2 font-bold">#</th>
              <th className="py-2 pr-3 font-bold">MCQ</th>
              <th className="py-2 pr-3 text-right font-bold">Solved</th>
              <th className="py-2 text-right font-bold">Correct</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((m, i) => {
              const acc = pct(m.correct, m.attempts);
              const color = acc >= 70 ? t.green : acc >= 40 ? t.gold : t.red;
              return (
                <tr key={m.key} style={{ borderTop: `1px solid ${t.border}` }}>
                  <td className="py-2.5 pr-2" style={{ fontFamily: FONT_MONO, color: t.textFaint }}>{i + 1}</td>
                  <td className="py-2.5 pr-3">
                    <div className="line-clamp-2 font-bold" style={{ lineHeight: 1.4 }}>{m.q}</div>
                    <div className="mt-0.5 text-[11px]" style={{ color: t.textFaint }}>
                      {[subjectLabel(m.subjectId), m.moduleName, m.block ? `Block ${m.block}` : ""].filter(Boolean).join(" · ")}
                    </div>
                  </td>
                  <td className="py-2.5 pr-3 text-right" style={{ fontFamily: FONT_MONO, fontWeight: 700 }}>{m.attempts.toLocaleString()}</td>
                  <td className="py-2.5 text-right" style={{ fontFamily: FONT_MONO, fontWeight: 700, color }}>{acc}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );

  return (
    <Card t={t} style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}>
      <div className="mb-1 flex items-center gap-2">
        <Activity size={16} color={t.purple} />
        <span style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 15 }}>MCQ Activity</span>
      </div>
      <p className="mb-4 text-xs" style={{ color: t.textMuted }}>
        Answered MCQs from signed-in students (skipped ones and admin previews aren&apos;t counted). Times are Pakistan time. Tracking starts from
        when this feature was deployed.
      </p>

      {error && (
        <div className="mb-3 flex items-start gap-2 rounded-xl px-3 py-2 text-xs font-bold" style={{ backgroundColor: `${t.amber}20`, color: t.amber }}>
          <AlertTriangle size={15} className="mt-0.5 shrink-0" />
          <span>Couldn&apos;t load MCQ analytics ({error}). Deploy the updated <code>firestore.rules</code> (they add <code>mcq_stats</code> and <code>mcq_activity_daily</code>).</span>
        </div>
      )}

      {days === null || top === null ? (
        <Spinner t={t} size={20} label="Loading MCQ activity…" />
      ) : view.total === 0 ? (
        <p className="text-sm" style={{ color: t.textFaint }}>No MCQs solved yet. Stats appear as students finish quizzes.</p>
      ) : (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stat("Solved today", view.todayTotal.toLocaleString(), <Target size={12} />)}
            {stat("Last 7 days", view.last7.toLocaleString(), <Flame size={12} />)}
            {stat(`Last ${DAYS} days`, view.total.toLocaleString(), <Activity size={12} />)}
            {stat("Peak hour", view.peak.count ? hourLabel(view.peak.hour) : "-", <Clock size={12} />)}
          </div>
          <p className="-mt-3 text-xs" style={{ color: t.textMuted }}>
            Overall accuracy <b>{view.accuracy}%</b>
            {view.busiestDay.count > 0 && <> · busiest day of the week <b>{view.busiestDay.label}</b></>}
          </p>

          <div>
            <div className="mb-2 text-sm font-bold">When are MCQs solved? (hour of day, last {DAYS} days)</div>
            <div style={{ width: "100%", height: 220 }}>
              <ResponsiveContainer>
                <BarChart data={view.hours} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={t.border} />
                  <XAxis dataKey="label" interval={2} tick={axis} axisLine={{ stroke: t.border }} tickLine={false} />
                  <YAxis allowDecimals={false} tick={axis} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tip} labelStyle={{ color: t.text, fontWeight: 700 }} formatter={(v) => [v, "MCQs solved"]} />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {view.hours.map((h) => (
                      <Cell key={h.hour} fill={h.hour === view.peak.hour && h.count > 0 ? t.gold : t.purpleStrong} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <div className="mb-2 text-sm font-bold">MCQs solved per day</div>
              <div style={{ width: "100%", height: 180 }}>
                <ResponsiveContainer>
                  <BarChart data={view.rows} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={t.border} />
                    <XAxis dataKey="date" tickFormatter={(v: string) => v.slice(5)} tick={axis} axisLine={{ stroke: t.border }} tickLine={false} />
                    <YAxis allowDecimals={false} tick={axis} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tip} labelStyle={{ color: t.text, fontWeight: 700 }} formatter={(v) => [v, "MCQs solved"]} />
                    <Bar dataKey="total" fill={t.teal} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div>
              <div className="mb-2 text-sm font-bold">By day of week</div>
              <div style={{ width: "100%", height: 180 }}>
                <ResponsiveContainer>
                  <BarChart data={view.weekday} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={t.border} />
                    <XAxis dataKey="label" tick={axis} axisLine={{ stroke: t.border }} tickLine={false} />
                    <YAxis allowDecimals={false} tick={axis} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tip} labelStyle={{ color: t.text, fontWeight: 700 }} formatter={(v) => [v, "MCQs solved"]} />
                    <Bar dataKey="count" fill={t.purpleStrong} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {view.subjects.length > 0 && (
            <div>
              <div className="mb-2 text-sm font-bold">Most-solved subjects (last {DAYS} days)</div>
              <div className="flex flex-col gap-2">
                {view.subjects.map((s) => (
                  <div key={s.id} className="flex items-center gap-3 text-xs">
                    <span className="w-28 shrink-0 truncate font-bold sm:w-40">{subjectLabel(s.id)}</span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full" style={{ backgroundColor: t.surfaceAlt }}>
                      <div className="h-full rounded-full" style={{ width: `${(s.count / view.subjects[0].count) * 100}%`, backgroundColor: t.purpleStrong }} />
                    </div>
                    <span className="w-14 shrink-0 text-right" style={{ fontFamily: FONT_MONO }}>{s.count.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="text-sm font-bold">Most-solved MCQs</div>
            {mcqTable(mostSolved, "No MCQ data yet.")}
          </div>

          <div>
            <div className="text-sm font-bold">Most-missed MCQs</div>
            <p className="text-xs" style={{ color: t.textFaint }}>Lowest accuracy among MCQs solved at least 5 times - good candidates to double-check the key.</p>
            {mcqTable(hardest, "Not enough attempts yet (an MCQ needs 5+).")}
          </div>
        </div>
      )}
    </Card>
  );
}
