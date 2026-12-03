import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import Card from "../components/Card";
import Btn from "../components/Btn";
import Logomark from "../components/Logomark";
import { THEME, FONT_DISPLAY } from "../theme";
import { useAppStore } from "../store/useAppStore";
import { verifyResetCode, confirmReset, applyEmailCode, authErrorMessage } from "../services/auth";

/**
 * Landing page for the links in Firebase's emails (password reset, email verification), served from
 * OUR domain instead of <project>.firebaseapp.com — that default domain is blocked or reset on some
 * networks, which is what made reset links fail with ERR_CONNECTION_RESET.
 * Set it in Firebase Console > Authentication > Templates > (pencil) > Customize action URL:
 *   https://YOUR-DOMAIN/auth-action
 */
export default function AuthAction() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const mode = params.get("mode");
  const code = params.get("oobCode") || "";
  const isDark = useAppStore((s) => s.isDark);
  const t = isDark ? THEME.dark : THEME.light;

  const [phase, setPhase] = useState<"checking" | "ready" | "done" | "error">("checking");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    const run = async () => {
      if (!code || (mode !== "resetPassword" && mode !== "verifyEmail")) {
        setError("This link isn't valid. Please request a new one from the login page.");
        setPhase("error");
        return;
      }
      try {
        if (mode === "resetPassword") {
          const mail = await verifyResetCode(code);
          if (!alive) return;
          setEmail(mail);
          setPhase("ready");
        } else {
          await applyEmailCode(code);
          if (alive) setPhase("done");
        }
      } catch (e) {
        if (!alive) return;
        setError(authErrorMessage(e));
        setPhase("error");
      }
    };
    run();
    return () => {
      alive = false;
    };
  }, [mode, code]);

  const submit = async () => {
    setError("");
    if (password.length < 6) return setError("Password must be at least 6 characters.");
    setBusy(true);
    try {
      await confirmReset(code, password);
      setPhase("done");
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const title = mode === "verifyEmail" ? "Verify your email" : "Choose a new password";
  const box = (color: string) => ({ backgroundColor: `${color}18`, color, lineHeight: 1.5 });

  return (
    <div className="mx-auto flex max-w-sm flex-col gap-5 pt-4 sm:pt-8 pb-12">
      <div className="text-center">
        <Logomark size={36} color={t.purple} />
        <h1 style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 24, marginTop: 10 }}>{title}</h1>
      </div>

      <Card t={t} className="flex flex-col gap-3">
        {phase === "checking" && (
          <div className="flex items-center justify-center gap-2 py-4 text-sm" style={{ color: t.textMuted }}>
            <Loader2 size={16} className="animate-spin" /> Checking your link…
          </div>
        )}

        {phase === "error" && (
          <>
            <div className="flex items-start gap-2 rounded-xl p-3 text-xs" style={box(t.red)}>
              <AlertTriangle size={15} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
            <Btn t={t} full onClick={() => navigate("/login")}>
              Back to log in
            </Btn>
          </>
        )}

        {phase === "ready" && (
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!busy) submit();
            }}
          >
            <p style={{ color: t.textMuted, fontSize: 13 }}>
              New password for <b>{email}</b>
            </p>
            <div className="relative">
              <input
                name="password"
                autoComplete="new-password"
                placeholder="New password (min. 6 characters)"
                type={show ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl px-4 py-3 pr-11 text-sm outline-none"
                style={{ backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text }}
              />
              <button
                type="button"
                onClick={() => setShow(!show)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1"
                style={{ color: t.textFaint }}
                aria-label={show ? "Hide password" : "Show password"}
              >
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {error && (
              <div className="flex items-start gap-2 rounded-xl p-3 text-xs" style={box(t.red)}>
                <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <Btn t={t} full type="submit" disabled={busy}>
              {busy ? "Saving…" : "Save new password"}
            </Btn>
          </form>
        )}

        {phase === "done" && (
          <>
            <div className="flex items-start gap-2 rounded-xl p-3 text-xs" style={box(t.green)}>
              <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
              <span>{mode === "verifyEmail" ? "Your email is verified. Thank you!" : "Your password was changed. You can now log in with it."}</span>
            </div>
            <Btn t={t} full onClick={() => navigate(mode === "verifyEmail" ? "/" : "/login")}>
              {mode === "verifyEmail" ? "Continue" : "Log in"}
            </Btn>
          </>
        )}
      </Card>
    </div>
  );
}
