import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, ChevronDown, Trash2, User, XCircle } from "lucide-react";
import Card from "../components/Card";
import Btn from "../components/Btn";
import AiExplain from "../components/AiExplain";
import ReportMcqButton from "../components/ReportMcqButton";
import { THEME, FONT_DISPLAY, FONT_MONO } from "../theme";
import { useAppStore } from "../store/useAppStore";
import { subscribeWrongMcqs, removeWrongMcq } from "../services/firestore";
import { SUBJECT_META } from "../data/subjects";
import { categoryOf } from "../utils/mcqCategory";
import type { WrongMcqRecord } from "../types";

const sourceLabel = (b: WrongMcqRecord) => {
  if (b.subjectId === "past-paper") return `Past Paper · ${b.moduleName} · Block ${b.block}`;
  const subject = SUBJECT_META[b.subjectId as keyof typeof SUBJECT_META]?.label || b.subjectId || "Mixed";
  return b.block > 0 ? `${subject} · ${b.moduleName} · Block ${b.block}` : `${subject} · ${b.moduleName}`;
};

export default function WrongMcqs() {
  const navigate = useNavigate();
  const isDark = useAppStore((s) => s.isDark);
  const uid = useAppStore((s) => s.uid);
  const t = isDark ? THEME.dark : THEME.light;
  const [items, setItems] = useState<WrongMcqRecord[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    if (!uid) return;
    return subscribeWrongMcqs(uid, setItems);
  }, [uid]);

  const groups = useMemo(() => {
    const map = new Map<string, { id: string; label: string; items: WrongMcqRecord[] }>();
    for (const b of items ?? []) {
      const c = b.category ? { id: b.category, label: b.categoryLabel || categoryOf(b.category).label } : categoryOf(b.subjectId);
      const g = map.get(c.id) ?? { id: c.id, label: c.label, items: [] };
      g.items.push(b);
      map.set(c.id, g);
    }
    return [...map.values()].sort((a, b) => (a.id === "uncategorized" ? 1 : b.id === "uncategorized" ? -1 : a.label.localeCompare(b.label)));
  }, [items]);

  useEffect(() => {
    if (filter !== "all" && !groups.some((g) => g.id === filter)) setFilter("all");
  }, [groups, filter]);

  if (!uid) {
    return (
      <div className="mx-auto flex max-w-sm flex-col items-center gap-4 py-16 text-center">
        <User size={30} color={t.purple} />
        <h1 style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 21 }}>Sign in to see your wrong MCQs</h1>
        <p style={{ color: t.textMuted, fontSize: 14 }}>Your mistakes sync to your account so you can revise them on any device.</p>
        <Btn t={t} onClick={() => navigate("/login")}>
          Log in
        </Btn>
      </div>
    );
  }

  const visible = filter === "all" ? groups : groups.filter((g) => g.id === filter);
  const total = items?.length ?? 0;

  return (
    <div>
      <h1 style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 26, marginBottom: 4 }}>Wrong MCQs</h1>
      <p style={{ color: t.textMuted, fontSize: 14, marginBottom: 18 }}>
        MCQs you answered wrongly. Answer one correctly later and it leaves this list automatically, or tap the bin once you've got it.
      </p>

      {items === null ? null : total === 0 ? (
        <Card t={t} className="text-center">
          <CheckCircle2 size={22} color={t.green} className="mx-auto mb-2" />
          <p className="text-sm" style={{ color: t.textMuted }}>
            No wrong MCQs right now. Mistakes from practice, past papers and tests will appear here after you finish a session.
          </p>
        </Card>
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap gap-2">
            {[{ id: "all", label: "All", n: total }, ...groups.map((g) => ({ id: g.id, label: g.label, n: g.items.length }))].map((c) => {
              const active = filter === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setFilter(c.id)}
                  aria-pressed={active}
                  className="rounded-full px-3 py-1.5 text-xs font-bold"
                  style={{
                    backgroundColor: active ? `${t.red}18` : t.surfaceAlt,
                    border: `1.5px solid ${active ? t.red : t.border}`,
                    color: active ? t.red : t.textMuted,
                  }}
                >
                  {c.label} <span style={{ fontFamily: FONT_MONO, opacity: 0.8 }}>{c.n}</span>
                </button>
              );
            })}
          </div>

          {visible.map((g) => (
            <section key={g.id} className="flex flex-col gap-3">
              <h2 style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 16 }}>
                {g.label} <span style={{ fontFamily: FONT_MONO, fontSize: 12, color: t.textFaint }}>({g.items.length})</span>
              </h2>
              {g.items.map((b) => {
                const open = openId === b.id;
                return (
                  <Card key={b.id} t={t} className="flex flex-col gap-3">
                    <div className="flex items-center gap-4">
                      <button onClick={() => setOpenId(open ? null : b.id)} className="flex min-w-0 flex-1 items-center gap-4 text-left" aria-expanded={open}>
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: `${t.red}22` }}>
                          <XCircle size={16} color={t.red} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className={`text-sm font-bold ${open ? "" : "truncate"}`}>{b.question.q}</p>
                          <span style={{ fontSize: 12, color: t.textFaint }}>
                            {sourceLabel(b)}
                            {b.wrongCount > 1 ? ` · wrong ${b.wrongCount}×` : ""}
                          </span>
                        </div>
                        <ChevronDown size={16} color={t.textFaint} style={{ transform: open ? "rotate(180deg)" : undefined, transition: "transform 120ms" }} />
                      </button>
                      <button onClick={() => removeWrongMcq(uid, b.id)} title="Remove from wrong MCQs" aria-label="Remove from wrong MCQs">
                        <Trash2 size={17} color={t.textFaint} />
                      </button>
                    </div>

                    {open && (
                      <div className="flex flex-col gap-1.5 rounded-2xl p-3" style={{ backgroundColor: t.surfaceAlt }}>
                        {b.question.options.map((opt, oi) => {
                          const isCorrect = oi === b.question.correct;
                          const isPicked = oi === b.selected;
                          return (
                            <div
                              key={oi}
                              className="flex items-start gap-2 text-xs"
                              style={{ color: isCorrect ? t.green : isPicked ? t.red : t.textMuted, fontWeight: isCorrect || isPicked ? 700 : 500 }}
                            >
                              <span style={{ fontFamily: FONT_MONO }}>{String.fromCharCode(65 + oi)}.</span>
                              <span className="flex-1">
                                {opt}
                                {isPicked && !isCorrect && <em style={{ fontWeight: 500 }}> (your answer)</em>}
                              </span>
                              {isCorrect && <CheckCircle2 size={13} className="mt-0.5 shrink-0" />}
                              {isPicked && !isCorrect && <XCircle size={13} className="mt-0.5 shrink-0" />}
                            </div>
                          );
                        })}
                        {b.question.explanation && (
                          <p className="mt-1 text-xs" style={{ color: t.textMuted, lineHeight: 1.6 }}>
                            {b.question.explanation}
                          </p>
                        )}
                        <div className="mt-1">
                          <AiExplain
                            question={b.question.q}
                            options={b.question.options}
                            correct={b.question.correct}
                            selected={b.selected}
                            explanation={b.question.explanation}
                          />
                        </div>
                        <div className="mt-1">
                          <ReportMcqButton t={t} compact question={b.question} context={{ subjectId: b.subjectId, moduleName: b.moduleName, block: b.block }} />
                        </div>
                      </div>
                    )}
                  </Card>
                );
              })}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
