import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Flag, Loader2, X } from "lucide-react";
import Btn from "./Btn";
import { FONT_BODY, FONT_DISPLAY, type ThemeTokens } from "../theme";
import { useAppStore } from "../store/useAppStore";
import { MAX_REPORT_NOTE_CHARS, REPORT_REASONS, submitMcqReport, type ReportContext } from "../services/mcqReports";
import type { McqReportReason, ReportableMcq } from "../types";

interface Props {
  t: ThemeTokens;
  question: ReportableMcq;
  context: ReportContext;
  /** Smaller text-style button (for tight spots like review lists). */
  compact?: boolean;
  /** Stretch to the full width of the container. */
  full?: boolean;
}

/** "Report as wrong" button + popup. Signed-in students send the report to the admin panel. */
export default function ReportMcqButton({ t, question, context, compact, full }: Props) {
  const navigate = useNavigate();
  const uid = useAppStore((s) => s.uid);
  const displayName = useAppStore((s) => s.displayName);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<McqReportReason>("wrong_answer");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const close = () => {
    setOpen(false);
    // Reset after the close so the next question starts clean.
    setTimeout(() => {
      setDone(false);
      setError(null);
      setNote("");
      setReason("wrong_answer");
    }, 150);
  };

  const send = async () => {
    if (!uid || busy) return;
    setBusy(true);
    setError(null);
    try {
      await submitMcqReport({ uid, displayName, question, reason, note, context });
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't send the report. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center justify-center gap-1.5 rounded-2xl font-bold transition-transform active:scale-[0.97] ${
          compact ? "px-2.5 py-1.5 text-xs" : "px-4 py-2 text-sm"
        } ${full ? "w-full" : ""}`}
        style={{ fontFamily: FONT_BODY, color: t.red, backgroundColor: `${t.red}12`, border: `1.5px solid ${t.red}55` }}
      >
        <Flag size={compact ? 13 : 15} /> Report as wrong
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-4"
          onClick={close}
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl p-5 sm:max-w-md sm:rounded-3xl"
            style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}`, color: t.text }}
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <h3 style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 18 }}>Report this MCQ</h3>
              <button onClick={close} aria-label="Close" style={{ color: t.textFaint }}>
                <X size={18} />
              </button>
            </div>

            {!uid ? (
              <>
                <p className="mb-4 text-sm" style={{ color: t.textMuted, lineHeight: 1.55 }}>
                  Log in to report a wrong MCQ so our team can review and fix it.
                </p>
                <Btn t={t} full onClick={() => navigate("/login")}>
                  Log in
                </Btn>
              </>
            ) : done ? (
              <div className="flex flex-col items-center gap-3 py-4 text-center">
                <CheckCircle2 size={36} color={t.green} />
                <p style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 17 }}>Thanks for the report!</p>
                <p className="text-sm" style={{ color: t.textMuted }}>Our team will check this question and fix it if needed.</p>
                <Btn t={t} full onClick={close}>
                  Done
                </Btn>
              </div>
            ) : (
              <>
                <div className="mb-4 rounded-2xl p-3 text-sm font-bold" style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}` }}>
                  <span className="line-clamp-3">{question.q}</span>
                </div>

                <span className="mb-2 block text-xs font-bold uppercase tracking-wide" style={{ color: t.textFaint }}>
                  What's wrong?
                </span>
                <div className="mb-4 flex flex-col gap-2">
                  {REPORT_REASONS.map((r) => {
                    const active = reason === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setReason(r.id)}
                        className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-bold"
                        style={{
                          backgroundColor: active ? `${t.red}18` : "transparent",
                          border: `1.5px solid ${active ? t.red : t.border}`,
                          color: active ? t.red : t.textMuted,
                        }}
                        aria-pressed={active}
                      >
                        <span
                          className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full"
                          style={{ border: `2px solid ${active ? t.red : t.textFaint}` }}
                        >
                          {active && <span className="h-2 w-2 rounded-full" style={{ backgroundColor: t.red }} />}
                        </span>
                        {r.label}
                      </button>
                    );
                  })}
                </div>

                <span className="mb-2 block text-xs font-bold uppercase tracking-wide" style={{ color: t.textFaint }}>
                  Details (optional)
                </span>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value.slice(0, MAX_REPORT_NOTE_CHARS))}
                  rows={3}
                  placeholder="e.g. The correct answer should be C because..."
                  className="mb-1 w-full resize-none rounded-xl p-3 text-sm outline-none"
                  style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text, fontFamily: FONT_BODY }}
                />
                <div className="mb-4 text-right text-[11px]" style={{ color: t.textFaint }}>
                  {note.length}/{MAX_REPORT_NOTE_CHARS}
                </div>

                {error && (
                  <p className="mb-3 rounded-xl px-3 py-2 text-xs font-bold" style={{ backgroundColor: `${t.red}18`, color: t.red }}>
                    {error}
                  </p>
                )}
                <Btn t={t} full icon={busy ? Loader2 : Flag} spin={busy} disabled={busy} onClick={send}>
                  Send report
                </Btn>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
