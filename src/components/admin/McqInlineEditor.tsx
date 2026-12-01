import { useEffect, useState } from "react";
import { Loader2, Plus, Save, X } from "lucide-react";
import { FONT_BODY, FONT_MONO, type ThemeTokens } from "../../theme";
import { countMcqCopies, describeCopies, totalCopies, validateMcqEdit, type McqCopyCounts, type McqEdit } from "../../services/mcqEditor";
import type { MCQ } from "../../types";

interface Props {
  t: ThemeTokens;
  question: MCQ;
  subjectId: string;
  /** Called with the edited MCQ; throw to show an error inside the editor. */
  onSave: (edited: McqEdit, resolveAfter: boolean) => Promise<void>;
  onCancel: () => void;
}

/** Edit an MCQ in place: question, options, which one is correct, explanation. Applied to every copy on save. */
export default function McqInlineEditor({ t, question, subjectId, onSave, onCancel }: Props) {
  const [q, setQ] = useState(question.q);
  const [options, setOptions] = useState<string[]>(question.options);
  const [correct, setCorrect] = useState(question.correct);
  const [explanation, setExplanation] = useState(question.explanation || "");
  const [resolveAfter, setResolveAfter] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copies, setCopies] = useState<McqCopyCounts | null>(null);

  useEffect(() => {
    let alive = true;
    countMcqCopies(question.q, subjectId)
      .then((c) => alive && setCopies(c))
      .catch(() => alive && setCopies(null));
    return () => {
      alive = false;
    };
  }, [question.q, subjectId]);

  const field = {
    backgroundColor: t.surface,
    border: `1.5px solid ${t.border}`,
    color: t.text,
    fontFamily: FONT_BODY,
  } as const;

  const removeOption = (i: number) => {
    if (options.length <= 2) return;
    setOptions(options.filter((_, idx) => idx !== i));
    setCorrect((c) => (c === i ? 0 : c > i ? c - 1 : c));
  };

  const save = async () => {
    const edit: McqEdit = { q, options, correct, explanation };
    const problem = validateMcqEdit(edit);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSave(edit, resolveAfter);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save. Please try again.");
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl p-3" style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.purpleStrong}` }}>
      <label className="text-[11px] font-bold uppercase tracking-wide" style={{ color: t.textFaint }}>Question</label>
      <textarea value={q} onChange={(e) => setQ(e.target.value)} rows={3} className="w-full resize-y rounded-xl p-2.5 text-sm outline-none" style={field} />

      <label className="text-[11px] font-bold uppercase tracking-wide" style={{ color: t.textFaint }}>
        Options (tap the circle to mark the correct one)
      </label>
      <div className="flex flex-col gap-2">
        {options.map((opt, i) => (
          <div key={i} className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCorrect(i)}
              aria-label={`Mark option ${String.fromCharCode(65 + i)} correct`}
              aria-pressed={correct === i}
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
              style={{ border: `2px solid ${correct === i ? t.green : t.textFaint}` }}
            >
              {correct === i && <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: t.green }} />}
            </button>
            <span className="text-xs font-bold" style={{ fontFamily: FONT_MONO, color: correct === i ? t.green : t.textMuted }}>
              {String.fromCharCode(65 + i)}.
            </span>
            <input
              value={opt}
              onChange={(e) => setOptions(options.map((o, idx) => (idx === i ? e.target.value : o)))}
              className="min-w-0 flex-1 rounded-xl px-2.5 py-2 text-sm outline-none"
              style={{ ...field, borderColor: correct === i ? t.green : t.border }}
            />
            <button
              type="button"
              onClick={() => removeOption(i)}
              disabled={options.length <= 2}
              aria-label="Remove option"
              className="p-1 disabled:opacity-30"
              style={{ color: t.red }}
            >
              <X size={15} />
            </button>
          </div>
        ))}
        {options.length < 6 && (
          <button
            type="button"
            onClick={() => setOptions([...options, ""])}
            className="inline-flex items-center gap-1 self-start rounded-lg px-2 py-1 text-xs font-bold"
            style={{ color: t.teal }}
          >
            <Plus size={13} /> Add option
          </button>
        )}
      </div>

      <label className="text-[11px] font-bold uppercase tracking-wide" style={{ color: t.textFaint }}>Explanation</label>
      <textarea value={explanation} onChange={(e) => setExplanation(e.target.value)} rows={4} className="w-full resize-y rounded-xl p-2.5 text-sm outline-none" style={field} />

      <p className="text-[11px]" style={{ color: t.textFaint }}>
        {copies === null
          ? "Checking where this MCQ is used…"
          : totalCopies(copies) === 0
          ? "Couldn't find this MCQ in the database (it may be a built-in sample question), so saving will only update the report."
          : `Saving updates every copy: ${describeCopies(copies)}.`}
      </p>

      <label className="flex items-center gap-2 text-xs font-bold" style={{ color: t.textMuted }}>
        <input type="checkbox" checked={resolveAfter} onChange={(e) => setResolveAfter(e.target.checked)} />
        Mark this report resolved after saving
      </label>

      {error && (
        <p className="rounded-xl px-3 py-2 text-xs font-bold" style={{ backgroundColor: `${t.red}18`, color: t.red }}>{error}</p>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white disabled:opacity-60"
          style={{ backgroundColor: t.purpleStrong }}
        >
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Save changes
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="rounded-xl px-3.5 py-2 text-xs font-bold"
          style={{ color: t.textMuted, border: `1.5px solid ${t.border}` }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
