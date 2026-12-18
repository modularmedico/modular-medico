import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, XCircle } from "lucide-react";
import Card from "./Card";
import { FONT_DISPLAY, FONT_MONO, type ThemeTokens } from "../theme";
import { useAppStore } from "../store/useAppStore";
import { subscribeWrongMcqs } from "../services/firestore";
import { categoryOf } from "../utils/mcqCategory";
import type { WrongMcqRecord } from "../types";

/** Homepage "Wrong MCQs" dashboard: how many MCQs the student got wrong, by subject, with a way in. */
export default function WrongMcqsDashboard({ t }: { t: ThemeTokens }) {
  const navigate = useNavigate();
  const uid = useAppStore((s) => s.uid);
  const [items, setItems] = useState<WrongMcqRecord[] | null>(null);

  useEffect(() => {
    if (!uid) {
      setItems(null);
      return;
    }
    return subscribeWrongMcqs(uid, setItems);
  }, [uid]);

  const bySubject = useMemo(() => {
    const map = new Map<string, { label: string; n: number }>();
    for (const w of items ?? []) {
      const c = w.category ? { id: w.category, label: w.categoryLabel || categoryOf(w.category).label } : categoryOf(w.subjectId);
      const row = map.get(c.id) ?? { label: c.label, n: 0 };
      row.n += 1;
      map.set(c.id, row);
    }
    return [...map.values()].sort((a, b) => b.n - a.n).slice(0, 6);
  }, [items]);

  if (!uid) return null;
  const count = items?.length ?? 0;

  return (
    <section className="flex flex-col gap-3">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider" style={{ color: t.red }}>
          Your dashboard
        </span>
        <h2 style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 24, marginTop: 4 }}>Wrong MCQs</h2>
      </div>
      <Card
        t={t}
        onClick={() => navigate("/wrong-mcqs")}
        className="flex flex-col gap-4 transition-all hover:scale-[1.01]"
        style={{ border: `1.5px solid ${t.red}55` }}
      >
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl" style={{ backgroundColor: `${t.red}1f` }}>
            <XCircle size={24} color={t.red} />
          </div>
          <div className="min-w-0 flex-1">
            <div style={{ fontFamily: FONT_DISPLAY, fontWeight: 700 }} className="text-[22px] leading-tight">
              {items === null ? "…" : count}{" "}
              <span className="text-sm font-semibold" style={{ color: t.textMuted }}>
                {count === 1 ? "MCQ to revise" : "MCQs to revise"}
              </span>
            </div>
            <p className="mt-0.5 text-[13px]" style={{ color: t.textMuted }}>
              {count === 0
                ? "Questions you get wrong in practice, past papers and tests show up here. Answer one correctly later and it clears."
                : "Every MCQ you answered wrongly, ready to review."}
            </p>
          </div>
          <ArrowRight size={18} color={t.red} className="shrink-0" />
        </div>
        {bySubject.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {bySubject.map((s) => (
              <span
                key={s.label}
                className="rounded-full px-3 py-1 text-xs font-bold"
                style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.textMuted }}
              >
                {s.label} <span style={{ fontFamily: FONT_MONO, color: t.red }}>{s.n}</span>
              </span>
            ))}
          </div>
        )}
      </Card>
    </section>
  );
}
