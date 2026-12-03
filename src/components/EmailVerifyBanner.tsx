import { useEffect, useState } from "react";
import { MailWarning } from "lucide-react";
import type { User } from "firebase/auth";
import { FONT_BODY, THEME } from "../theme";
import { useAppStore } from "../store/useAppStore";
import { subscribeAuth, resendVerificationEmail, refreshEmailVerified, authErrorMessage } from "../services/auth";

/**
 * Homepage banner for signed-in students who haven't verified their email yet.
 * Sign-up sends the verification email; this lets them resend it or confirm once done.
 * It never blocks access to the app.
 */
export default function EmailVerifyBanner() {
  const isDark = useAppStore((s) => s.isDark);
  const t = isDark ? THEME.dark : THEME.light;
  const [user, setUser] = useState<User | null>(null);
  const [verified, setVerified] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(
    () =>
      subscribeAuth((u) => {
        setUser(u);
        setVerified(!u || u.emailVerified);
      }),
    []
  );

  if (!user || verified) return null;

  const resend = async () => {
    setBusy(true);
    setMsg("");
    try {
      await resendVerificationEmail();
      setMsg(`Verification link sent to ${user.email}. Check your inbox and spam folder.`);
    } catch (e) {
      setMsg(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const check = async () => {
    setBusy(true);
    setMsg("");
    try {
      if (await refreshEmailVerified()) setVerified(true);
      else setMsg("Not verified yet — open the link in the email we sent, then tap this again.");
    } catch (e) {
      setMsg(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mb-4 flex flex-col gap-2 rounded-2xl p-4" style={{ backgroundColor: `${t.gold}1f`, border: `1.5px solid ${t.gold}`, fontFamily: FONT_BODY }}>
      <div className="flex items-start gap-3">
        <MailWarning size={18} color={t.gold} className="mt-0.5 shrink-0" />
        <div className="min-w-0">
          <p className="text-sm font-bold">Verify your email</p>
          <p style={{ color: t.textMuted, fontSize: 12.5, lineHeight: 1.5 }}>
            Confirm <b>{user.email}</b> so you can recover your account if you ever forget your password.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 pl-8">
        <button type="button" disabled={busy} onClick={resend} className="rounded-xl px-3 py-1.5 text-xs font-extrabold disabled:opacity-50" style={{ backgroundColor: t.gold, color: "#241A08" }}>
          Resend email
        </button>
        <button type="button" disabled={busy} onClick={check} className="rounded-xl px-3 py-1.5 text-xs font-bold disabled:opacity-50" style={{ border: `1.5px solid ${t.border}`, color: t.text }}>
          I've verified
        </button>
      </div>
      {msg && <p className="pl-8" style={{ color: t.textMuted, fontSize: 12 }}>{msg}</p>}
    </div>
  );
}
