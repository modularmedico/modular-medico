import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Eye, EyeOff, ArrowLeft } from "lucide-react";
import Card from "../components/Card";
import Btn from "../components/Btn";
import Logomark from "../components/Logomark";
import { THEME, FONT_DISPLAY, FONT_MONO } from "../theme";
import { useAppStore } from "../store/useAppStore";
import CollegeSelect from "../components/CollegeSelect";
import { MBBS_YEARS, OTHER_COLLEGE } from "../data/pakistanColleges";
import Toggle from "../components/Toggle";
import { signUp, logIn, authErrorMessage, getLoginPrefs, sendPasswordReset, signInWithGoogle, completeGoogleRedirect } from "../services/auth";

export default function Auth() {
  const navigate = useNavigate();
  const location = useLocation();
  const mode = location.pathname === "/signup" ? "signup" : "login";
  const isDark = useAppStore((s) => s.isDark);
  const t = isDark ? THEME.dark : THEME.light;
  // "Save login details" is ON by default; if the student turned it off earlier, respect that.
  const [prefs] = useState(getLoginPrefs);
  const [remember, setRemember] = useState(prefs.remember);
  const [form, setForm] = useState({ name: "", email: prefs.email, password: "", college: "", otherCollege: "", mbbsYear: "" });
  const [view, setView] = useState<"form" | "forgot">("form");
  const [resetSent, setResetSent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const goAfterGoogle = (isNew: boolean) => navigate(isNew ? "/paywall" : "/");

  const googleSignIn = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await signInWithGoogle(remember);
      if (res) goAfterGoogle(res.isNew);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      // Closing the Google window isn't an error worth showing.
      if (code !== "auth/popup-closed-by-user") setError(authErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // Returning from the redirect fallback (popup blocked): finish the sign-in.
  useEffect(() => {
    completeGoogleRedirect()
      .then((res) => res && goAfterGoogle(res.isNew))
      .catch((err) => setError(authErrorMessage(err)));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const submitReset = async () => {
    setError("");
    const cleanEmail = form.email.trim();
    if (!cleanEmail) {
      setError("Please enter the email address you signed up with.");
      return;
    }
    setLoading(true);
    try {
      await sendPasswordReset(cleanEmail);
      setResetSent(true);
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const submit = async () => {
    setError("");
    const cleanEmail = form.email.trim();
    if (!cleanEmail) {
      setError("Please enter your email address.");
      return;
    }
    if (!form.password) {
      setError("Please enter your password.");
      return;
    }
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    const college = form.college === OTHER_COLLEGE ? form.otherCollege.trim() : form.college;
    if (mode === "signup") {
      if (!college) {
        setError(form.college === OTHER_COLLEGE ? "Please type your medical college name." : "Please select your medical college.");
        return;
      }
      if (!form.mbbsYear) {
        setError("Please select your MBBS year.");
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === "signup") {
        await signUp(form.name, cleanEmail, form.password, college, form.mbbsYear, remember);
        navigate("/paywall");
      } else {
        await logIn(cleanEmail, form.password, remember);
        navigate("/");
      }
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (view === "forgot") {
    return (
      <div className="mx-auto flex max-w-sm flex-col gap-5 pt-4 sm:pt-8 pb-12">
        <div className="text-center">
          <Logomark size={36} color={t.purple} />
          <h1 style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 24, marginTop: 10 }}>Reset your password</h1>
          <p style={{ color: t.textMuted, fontSize: 13, marginTop: 4 }}>
            Enter your account email and we'll send you a link to choose a new password.
          </p>
        </div>

        <Card t={t}>
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!loading) submitReset();
            }}
          >
            {resetSent ? (
              <div className="flex items-start gap-2 rounded-xl p-3 text-xs" style={{ backgroundColor: `${t.green}18`, color: t.green, lineHeight: 1.5 }}>
                <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
                <span>
                  If an account exists for <b>{form.email.trim()}</b>, a password reset link is on its way. Check your inbox (and spam
                  folder), then come back and log in.
                </span>
              </div>
            ) : (
              <>
                <div>
                  <label className="mb-1 block text-xs font-bold" style={{ color: t.textFaint }}>
                    Email address
                  </label>
                  <input
                    name="email"
                    autoComplete="email"
                    placeholder="student@example.com"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-xl px-4 py-3 text-sm outline-none transition-colors"
                    style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
                  />
                </div>
                {error && (
                  <div className="flex items-start gap-2 rounded-xl p-3 text-xs" style={{ backgroundColor: `${t.red}18`, color: t.red, lineHeight: 1.4 }}>
                    <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}
                <Btn t={t} full type="submit" disabled={loading}>
                  {loading ? "Sending…" : "Send reset link"}
                </Btn>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setView("form");
                setResetSent(false);
                setError("");
              }}
              className="flex items-center justify-center gap-1.5 py-1 text-center text-xs font-bold"
              style={{ color: t.teal, fontFamily: FONT_MONO }}
            >
              <ArrowLeft size={13} /> Back to log in
            </button>
          </form>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-sm flex-col gap-5 pt-4 sm:pt-8 pb-12">
      <div className="text-center">
        <Logomark size={36} color={t.purple} />
        <h1 style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 24, marginTop: 10 }}>
          {mode === "login" ? "Welcome back" : "Create your account"}
        </h1>
        <p style={{ color: t.textMuted, fontSize: 13, marginTop: 4 }}>
          Sync your MB practice, spaced repetition, and streaks across devices.
        </p>
      </div>

      <Card t={t}>
       <div className="mb-3 flex flex-col gap-3">
        <button
          type="button"
          onClick={googleSignIn}
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2.5 rounded-2xl px-5 py-3 text-sm font-extrabold transition-transform active:scale-[0.97] disabled:opacity-40"
          style={{ backgroundColor: "#fff", color: "#1f1f1f", border: "1.5px solid #dadce0" }}
        >
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
          </svg>
          Continue with Google
        </button>
        <div className="flex items-center gap-3" style={{ color: t.textFaint, fontSize: 11, fontFamily: FONT_MONO }}>
          <span className="h-px flex-1" style={{ backgroundColor: t.border }} />
          or use email
          <span className="h-px flex-1" style={{ backgroundColor: t.border }} />
        </div>
       </div>
       <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!loading) submit();
        }}
       >
        {mode === "signup" && (
          <div>
            <label className="mb-1 block text-xs font-bold" style={{ color: t.textFaint }}>
              Full name
            </label>
            <input
              name="name"
              autoComplete="name"
              placeholder="e.g. Dr. Alex Chen"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl px-4 py-3 text-sm outline-none transition-colors"
              style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
            />
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-bold" style={{ color: t.textFaint }}>
            Email address
          </label>
          <input
            name="email"
            autoComplete="email"
            placeholder="student@example.com"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full rounded-xl px-4 py-3 text-sm outline-none transition-colors"
            style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
          />
        </div>

        {mode === "signup" && (
          <>
            <div>
              <label className="mb-1 block text-xs font-bold" style={{ color: t.textFaint }}>
                Medical college
              </label>
              <CollegeSelect t={t} value={form.college} onChange={(v) => setForm({ ...form, college: v })} />
              {form.college === OTHER_COLLEGE && (
                <input
                  placeholder="Type your medical college name"
                  value={form.otherCollege}
                  maxLength={100}
                  onChange={(e) => setForm({ ...form, otherCollege: e.target.value })}
                  className="mt-2 w-full rounded-xl px-4 py-3 text-sm outline-none transition-colors"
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
                  const active = form.mbbsYear === y.id;
                  return (
                    <button
                      key={y.id}
                      type="button"
                      onClick={() => setForm({ ...form, mbbsYear: y.id })}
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
          </>
        )}

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="block text-xs font-bold" style={{ color: t.textFaint }}>
              Password
            </label>
            {mode === "signup" && (
              <span style={{ fontSize: 11, color: t.textFaint, fontFamily: FONT_MONO }}>Min. 6 chars</span>
            )}
          </div>
          <div className="relative">
            <input
              name="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              placeholder="••••••••"
              type={showPassword ? "text" : "password"}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full rounded-xl px-4 py-3 pr-11 text-sm outline-none transition-colors"
              style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1"
              style={{ color: t.textFaint }}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold">Save login details</p>
            <p style={{ color: t.textFaint, fontSize: 11, lineHeight: 1.4 }}>Stay signed in on this device and remember your email</p>
          </div>
          <Toggle t={t} checked={remember} onChange={setRemember} />
        </div>

        {mode === "login" && (
          <button
            type="button"
            onClick={() => {
              setError("");
              setView("forgot");
            }}
            className="self-start text-xs font-bold"
            style={{ color: t.teal, fontFamily: FONT_MONO }}
          >
            Forgot password?
          </button>
        )}

        {error && (
          <div className="flex items-start gap-2 rounded-xl p-3 text-xs" style={{ backgroundColor: `${t.red}18`, color: t.red, lineHeight: 1.4 }}>
            <AlertTriangle size={15} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <Btn t={t} full type="submit" disabled={loading} style={{ marginTop: 4 }}>
          {loading ? "Please wait…" : mode === "login" ? "Log in" : "Create Account"}
        </Btn>

        <button
          type="button"
          onClick={() => {
            setError("");
            navigate(mode === "login" ? "/signup" : "/login");
          }}
          className="py-1 text-center text-xs font-bold"
          style={{ color: t.teal, fontFamily: FONT_MONO }}
        >
          {mode === "login" ? "New here? Create a free account" : "Already have an account? Log in"}
        </button>
       </form>
      </Card>

      <button onClick={() => navigate("/")} className="text-center text-xs" style={{ color: t.textFaint }}>
        Continue as guest instead
      </button>
    </div>
  );
}
