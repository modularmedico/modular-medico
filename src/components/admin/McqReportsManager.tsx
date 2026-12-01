import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Clipboard, Flag, Loader2, Pencil, RotateCcw, Trash2, XCircle } from "lucide-react";
import Card from "../Card";
import Pill from "../Pill";
import { FONT_DISPLAY, FONT_MONO, type ThemeTokens } from "../../theme";
import { SUBJECT_META } from "../../data/subjects";
import McqInlineEditor from "./McqInlineEditor";
import { REASON_LABEL, deleteMcqReport, setMcqReportStatus, subscribeAllMcqReports, updateReportQuestion } from "../../services/mcqReports";
import { deleteMcqEverywhere, describeCopies, totalCopies, updateMcqEverywhere } from "../../services/mcqEditor";
import type { McqReportDoc, McqReportStatus } from "../../types";

type Filter = McqReportStatus | "all";

const timeAgo = (ms: number) => {
  const m = Math.max(0, Math.round((Date.now() - ms) / 60000));
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return d < 30 ? `${d}d ago` : new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

/** Admin > MCQ Reports. Every "Report as wrong" a student sends lands here to be resolved or dismissed. */
export default function McqReportsManager({ t }: { t: ThemeTokens }) {
  const [reports, setReports] = useState<McqReportDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("open");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(
    () =>
      subscribeAllMcqReports(
        (list) => {
          setReports(list);
          setLoading(false);
          setLoadError(null);
        },
        (msg) => {
          setLoadError(msg);
          setLoading(false);
        }
      ),
    []
  );

  const counts = useMemo(
    () => ({
      open: reports.filter((r) => r.status === "open").length,
      resolved: reports.filter((r) => r.status === "resolved").length,
      dismissed: reports.filter((r) => r.status === "dismissed").length,
      all: reports.length,
    }),
    [reports]
  );
  // How many students reported the same MCQ (shared mcqKey).
  const perQuestion = useMemo(() => {
    const m: Record<string, number> = {};
    reports.forEach((r) => (m[r.mcqKey] = (m[r.mcqKey] ?? 0) + 1));
    return m;
  }, [reports]);
  const shown = useMemo(() => (filter === "all" ? reports : reports.filter((r) => r.status === filter)), [reports, filter]);

  const run = async (id: string, fn: () => Promise<void>) => {
    setBusyId(id);
    setInfo(null);
    try {
      await fn();
      setNotice(null);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "That didn't work. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const copyQuestion = async (r: McqReportDoc) => {
    try {
      await navigator.clipboard.writeText(r.question.q);
      setCopiedId(r.id);
      setTimeout(() => setCopiedId((c) => (c === r.id ? null : c)), 1500);
    } catch {
      /* clipboard blocked - ignore */
    }
  };

  const removeMcq = (r: McqReportDoc) => {
    if (!window.confirm("Remove this MCQ from the app? It will be deleted from the question bank, past papers, tests and mock tests. This cannot be undone.")) return;
    run(r.id, async () => {
      const c = await deleteMcqEverywhere(r.question, r.context.subjectId);
      await setMcqReportStatus(r.id, "resolved");
      setInfo(totalCopies(c) ? `MCQ removed (${describeCopies(c)}).` : "No copy of this MCQ was found in the database - report marked resolved.");
    });
  };

  const statusTone = (s: McqReportStatus) => (s === "open" ? "red" : s === "resolved" ? "green" : "muted");

  return (
    <div className="flex flex-col gap-5">
      {info && (
        <div
          className="flex items-center justify-between rounded-xl px-4 py-3 text-sm font-bold"
          style={{ backgroundColor: `${t.green}22`, border: `1.5px solid ${t.green}`, color: t.green }}
        >
          <span>{info}</span>
          <button onClick={() => setInfo(null)} className="text-xs opacity-75 hover:opacity-100">Dismiss</button>
        </div>
      )}
      {notice && (
        <div
          className="flex items-center justify-between rounded-xl px-4 py-3 text-sm font-bold"
          style={{ backgroundColor: `${t.red}22`, border: `1.5px solid ${t.red}`, color: t.red }}
        >
          <span>{notice}</span>
          <button onClick={() => setNotice(null)} className="text-xs opacity-75 hover:opacity-100">Dismiss</button>
        </div>
      )}
      {loadError && (
        <div
          className="flex items-start gap-2 rounded-2xl px-4 py-3 text-sm font-bold"
          style={{ backgroundColor: `${t.amber}20`, border: `1.5px solid ${t.amber}`, color: t.amber }}
        >
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            Couldn't load reports ({loadError}). Deploy the updated <code>firestore.rules</code> (they add the <code>mcq_reports</code>{" "}
            collection) and make sure your account has the admin claim.
          </span>
        </div>
      )}

      <Card t={t}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Flag size={18} color={t.red} />
            <h2 style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 18 }}>Reported MCQs</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Pill t={t} tone="red">{counts.open} open</Pill>
            <Pill t={t} tone="muted">{counts.all} total</Pill>
          </div>
        </div>
        <p className="mt-2 text-xs" style={{ color: t.textFaint }}>
          Students send these with the "Report as wrong" button on every question. Use <b>Edit MCQ</b> to fix the question, options, key or explanation right here (it updates every copy in the bank, past papers and tests), or <b>Remove MCQ</b> to delete it.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {(["open", "resolved", "dismissed", "all"] as const).map((k) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className="rounded-full px-3.5 py-1.5 text-xs font-bold capitalize"
              style={{
                backgroundColor: filter === k ? t.purpleStrong : "transparent",
                color: filter === k ? "#fff" : t.textMuted,
                border: `1.5px solid ${filter === k ? t.purpleStrong : t.border}`,
              }}
            >
              {k} ({counts[k]})
            </button>
          ))}
        </div>
      </Card>

      {loading ? (
        <div className="flex items-center gap-2 text-sm" style={{ color: t.textMuted }}>
          <Loader2 size={16} className="animate-spin" /> Loading reports&hellip;
        </div>
      ) : shown.length === 0 ? (
        <p className="py-6 text-center text-sm" style={{ color: t.textMuted }}>
          {filter === "open" ? "No open reports. Nice and clean!" : "Nothing here yet."}
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {shown.map((r) => {
            const busy = busyId === r.id;
            const subj = SUBJECT_META[r.context.subjectId as keyof typeof SUBJECT_META]?.label ?? (r.context.subjectId || "-");
            const where = [subj, r.context.moduleName, r.context.block ? `Block ${r.context.block}` : "", r.context.setTitle]
              .filter(Boolean)
              .join(" · ");
            const same = perQuestion[r.mcqKey] ?? 1;
            return (
              <Card key={r.id} t={t} className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Pill t={t} tone="red">{REASON_LABEL[r.reason]}</Pill>
                  <Pill t={t} tone={statusTone(r.status)}>{r.status}</Pill>
                  {same > 1 && <Pill t={t} tone="gold">{same} students reported this MCQ</Pill>}
                  <span className="ml-auto text-xs" style={{ color: t.textFaint }}>
                    {r.displayName} · {timeAgo(r.createdAt)}
                  </span>
                </div>

                {editingId === r.id ? (
                  <McqInlineEditor
                    t={t}
                    question={r.question}
                    subjectId={r.context.subjectId}
                    onCancel={() => setEditingId(null)}
                    onSave={async (edit, resolveAfter) => {
                      const c = await updateMcqEverywhere(r.question, edit, r.context.subjectId);
                      await updateReportQuestion(r.id, { ...r.question, ...edit });
                      if (resolveAfter) await setMcqReportStatus(r.id, "resolved");
                      setEditingId(null);
                      setInfo(totalCopies(c) ? `MCQ updated (${describeCopies(c)}).` : "Report updated, but no copy of this MCQ was found in the database.");
                    }}
                  />
                ) : (
                <>
                <p className="text-sm font-bold" style={{ lineHeight: 1.5 }}>{r.question.q}</p>

                <div className="flex flex-col gap-1.5 rounded-2xl p-3" style={{ backgroundColor: t.surfaceAlt }}>
                  {r.question.options.map((opt, oi) => {
                    const ok = oi === r.question.correct;
                    return (
                      <div key={oi} className="flex items-start gap-2 text-xs" style={{ color: ok ? t.green : t.textMuted, fontWeight: ok ? 700 : 500 }}>
                        <span style={{ fontFamily: FONT_MONO }}>{String.fromCharCode(65 + oi)}.</span>
                        <span className="flex-1">{opt}</span>
                        {ok && <span className="shrink-0 text-[10px] font-bold uppercase">marked correct</span>}
                      </div>
                    );
                  })}
                  {r.question.explanation && (
                    <p className="mt-1 text-xs" style={{ color: t.textMuted, lineHeight: 1.6 }}>{r.question.explanation}</p>
                  )}
                </div>
                </>
                )}

                {r.note && (
                  <div className="rounded-xl p-3 text-xs" style={{ border: `1.5px dashed ${t.red}77`, color: t.text, lineHeight: 1.6 }}>
                    <span className="font-bold" style={{ color: t.red }}>Student says: </span>
                    {r.note}
                  </div>
                )}

                {where && <div className="text-[11px]" style={{ color: t.textFaint }}>From: {where}</div>}

                <div className="flex flex-wrap items-center gap-2">
                  {r.status === "open" ? (
                    <>
                      <button
                        disabled={busy}
                        onClick={() => run(r.id, () => setMcqReportStatus(r.id, "resolved"))}
                        className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold disabled:opacity-50"
                        style={{ backgroundColor: `${t.green}22`, color: t.green, border: `1.5px solid ${t.green}` }}
                      >
                        <CheckCircle2 size={14} /> Mark resolved
                      </button>
                      <button
                        disabled={busy}
                        onClick={() => run(r.id, () => setMcqReportStatus(r.id, "dismissed"))}
                        className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold disabled:opacity-50"
                        style={{ color: t.textMuted, border: `1.5px solid ${t.border}` }}
                      >
                        <XCircle size={14} /> Dismiss
                      </button>
                    </>
                  ) : (
                    <button
                      disabled={busy}
                      onClick={() => run(r.id, () => setMcqReportStatus(r.id, "open"))}
                      className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold disabled:opacity-50"
                      style={{ color: t.textMuted, border: `1.5px solid ${t.border}` }}
                    >
                      <RotateCcw size={14} /> Reopen
                    </button>
                  )}
                  <button
                    disabled={busy || editingId === r.id}
                    onClick={() => setEditingId(r.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold disabled:opacity-50"
                    style={{ color: t.purpleStrong, border: `1.5px solid ${t.purpleStrong}` }}
                  >
                    <Pencil size={14} /> Edit MCQ
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => removeMcq(r)}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold disabled:opacity-50"
                    style={{ color: t.red, border: `1.5px solid ${t.red}66` }}
                  >
                    <Trash2 size={14} /> Remove MCQ
                  </button>
                  <button
                    onClick={() => copyQuestion(r)}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold"
                    style={{ color: t.teal, border: `1.5px solid ${t.border}` }}
                  >
                    <Clipboard size={14} /> {copiedId === r.id ? "Copied!" : "Copy question"}
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm("Delete this report? This cannot be undone.")) run(r.id, () => deleteMcqReport(r.id));
                    }}
                    className="ml-auto inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold disabled:opacity-50"
                    style={{ color: t.red }}
                    aria-label="Delete report"
                    title="Delete report only"
                  >
                    {busy ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
