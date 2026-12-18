import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { FONT_BODY, type ThemeTokens } from "../theme";
import { OTHER_COLLEGE, PAKISTAN_COLLEGE_GROUPS } from "../data/pakistanColleges";

interface Props {
  t: ThemeTokens;
  /** Selected college name, or OTHER_COLLEGE. */
  value: string;
  onChange: (v: string) => void;
}

/** Searchable drop-down of every medical college in Pakistan (type to filter, tap to choose). */
export default function CollegeSelect({ t, value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | TouchEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("touchstart", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("touchstart", close);
    };
  }, [open]);

  const groups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return PAKISTAN_COLLEGE_GROUPS;
    return PAKISTAN_COLLEGE_GROUPS.map((g) => ({ ...g, colleges: g.colleges.filter((c) => c.toLowerCase().includes(q)) })).filter((g) => g.colleges.length > 0);
  }, [search]);

  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
    setSearch("");
  };

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 rounded-xl px-4 py-3 text-left text-sm outline-none"
        style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${open ? t.purpleStrong : t.border}`, color: value ? t.text : t.textFaint, fontFamily: FONT_BODY }}
      >
        <span className="truncate">{value || "Select your medical college"}</span>
        <ChevronDown size={16} style={{ color: t.textFaint, transform: open ? "rotate(180deg)" : undefined }} />
      </button>

      {open && (
        <div
          className="absolute left-0 right-0 z-30 mt-1.5 overflow-hidden rounded-xl shadow-lg"
          style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}` }}
        >
          <div className="flex items-center gap-2 px-3 py-2" style={{ borderBottom: `1px solid ${t.border}` }}>
            <Search size={14} style={{ color: t.textFaint }} />
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search college or city…"
              className="w-full bg-transparent text-sm outline-none"
              style={{ color: t.text }}
            />
          </div>
          <div className="max-h-64 overflow-y-auto" role="listbox">
            {groups.map((g) => (
              <div key={g.region}>
                <div className="sticky top-0 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider" style={{ backgroundColor: t.surfaceAlt, color: t.textFaint }}>
                  {g.region}
                </div>
                {g.colleges.map((c) => (
                  <button
                    key={c}
                    type="button"
                    role="option"
                    aria-selected={value === c}
                    onClick={() => pick(c)}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm"
                    style={{ color: value === c ? t.purpleStrong : t.text, fontWeight: value === c ? 700 : 500 }}
                  >
                    <span>{c}</span>
                    {value === c && <Check size={14} />}
                  </button>
                ))}
              </div>
            ))}
            {groups.length === 0 && (
              <p className="px-3 py-3 text-xs" style={{ color: t.textFaint }}>No match found. Use “My college isn't listed” below to type it yourself.</p>
            )}
            <button
              type="button"
              onClick={() => pick(OTHER_COLLEGE)}
              className="w-full px-3 py-2.5 text-left text-sm font-bold"
              style={{ color: t.teal, borderTop: `1px solid ${t.border}` }}
            >
              + My college isn't listed - type it manually
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
