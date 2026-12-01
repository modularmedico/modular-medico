import { useEffect, useState } from "react";
import { GraduationCap, ChevronRight, X } from "lucide-react";
import { FONT_BODY, FONT_DISPLAY, THEME } from "../theme";
import { useAppStore } from "../store/useAppStore";
import { updateUserCollegeAndYear } from "../services/firestore";
import CollegeSelect from "./CollegeSelect";
import { MBBS_YEARS, OTHER_COLLEGE } from "../data/pakistanColleges";

/**
 * Homepage banner for signed-in students whose profile has no college and/or MBBS year.
 * Tapping it opens a popup to fill them in; the banner disappears once both are saved.
 */
export default function ProfileCompleteBanner() {
  const isDark = useAppStore((s) => s.isDark);
  const uid = useAppStore((s) => s.uid);
  const profile = useAppStore((s) => s.profile);
  const t = isDark ? THEME.dark : THEME.light;

  const [open, setOpen] = useState(false);
  const [college, setCollege] = useState("");
  const [otherCollege, setOtherCollege] = useState("");
  const [year, setYear] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Pre-fill whatever the student already has
  useEffect(() => {
    if (!open) return;
    setCollege(profile?.college ?? "");
    setYear(profile?.mbbsYear ?? "");
    setOtherCollege("");
    setError("");
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Wait for the profile to load (null) so we never flash the banner for complete profiles
  if (!uid || !profile) return null;
  const missing = !profile.college?.trim() || !profile.mbbsYear;
  if (!missing) return null;

  const save = async () => {
    const finalCollege = college === OTHER_COLLEGE ? otherCollege.trim() : college;
    if (!finalCollege) {
      setError(college === OTHER_COLLEGE ? "Please type your medical college name." : "Please select your medical college.");
      return;
    }
    if (!year) {
      setError("Please select your MBBS year.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await updateUserCollegeAndYear(uid, finalCollege, year);
      setOpen(false); // profile subscription updates the store -> banner unmounts itself
    } catch {
      setError("Couldn't save right now. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-3 rounded-2xl p-3 text-left sm:p-4"
        style={{ backgroundColor: t.surface, border: `1.5px solid ${t.gold}`, boxShadow: `0 8px 24px -14px ${t.gold}` }}
      >
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: `${t.gold}22` }}>
          <GraduationCap size={20} color={t.gold} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: t.gold }}>
            Complete your profile
          </div>
          <div className="text-sm font-bold" style={{ fontFamily: FONT_DISPLAY }}>
            Add your institution and MBBS year
          </div>
        </div>
        <ChevronRight size={18} color={t.textFaint} />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          style={{ backgroundColor: "rgba(10,6,20,0.65)", backdropFilter: "blur(4px)" }}
          onClick={() => !saving && setOpen(false)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-3xl p-6 shadow-2xl"
            style={{ backgroundColor: t.surface, border: `1.5px solid ${t.border}`, fontFamily: FONT_BODY }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setOpen(false)}
              disabled={saving}
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full"
              style={{ backgroundColor: t.surfaceAlt, color: t.textMuted }}
              aria-label="Close"
            >
              <X size={16} />
            </button>

            <h3 style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 19 }}>Update your profile</h3>
            <p className="mb-4 mt-1 text-xs" style={{ color: t.textFaint }}>
              Tell us where you study so we can tailor things for you.
            </p>

            <div className="flex flex-col gap-4">
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: t.textFaint }}>
                  Medical college
                </label>
                <CollegeSelect t={t} value={college} onChange={setCollege} />
                {college === OTHER_COLLEGE && (
                  <input
                    placeholder="Type your medical college name"
                    value={otherCollege}
                    maxLength={100}
                    onChange={(e) => setOtherCollege(e.target.value)}
                    className="mt-2 w-full rounded-xl px-4 py-3 text-sm outline-none"
                    style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                  />
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: t.textFaint }}>
                  MBBS year
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {MBBS_YEARS.map((y) => {
                    const active = year === y.id;
                    return (
                      <button
                        key={y.id}
                        type="button"
                        onClick={() => setYear(y.id)}
                        aria-pressed={active}
                        className="rounded-xl px-3 py-2.5 text-xs font-bold"
                        style={{
                          backgroundColor: active ? `${t.purpleStrong}18` : t.surfaceAlt,
                          border: `1.5px solid ${active ? t.purpleStrong : t.border}`,
                          color: active ? t.purpleStrong : t.textMuted,
                        }}
                      >
                        {y.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && (
                <p className="text-xs font-semibold" style={{ color: "#E5484D" }}>
                  {error}
                </p>
              )}

              <button
                onClick={save}
                disabled={saving}
                className="rounded-xl px-4 py-3 text-sm font-extrabold disabled:opacity-60"
                style={{ backgroundColor: t.gold, color: "#241A08" }}
              >
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
