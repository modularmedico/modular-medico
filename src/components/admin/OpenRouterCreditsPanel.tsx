import { useCallback, useEffect, useState } from "react";
import { Wallet, RefreshCw, AlertTriangle } from "lucide-react";
import Card from "../Card";
import Btn from "../Btn";
import Spinner from "../Spinner";
import { THEME, FONT_DISPLAY, FONT_MONO } from "../../theme";
import { useAppStore } from "../../store/useAppStore";
import { fetchOpenRouterCredits, type OpenRouterCredits } from "../../services/openrouterCredits";

const usd = (n: number | null | undefined, digits = 2) => (n === null || n === undefined ? "\u2014" : `$${n.toFixed(digits)}`);

/** Admin > AI Credits: how much OpenRouter money is left for the "Ask AI" feature. */
export default function OpenRouterCreditsPanel() {
  const isDark = useAppStore((s) => s.isDark);
  const t = isDark ? THEME.dark : THEME.light;

  const [data, setData] = useState<OpenRouterCredits | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (refresh = false) => {
    setLoading(true);
    setError("");
    try {
      setData(await fetchOpenRouterCredits(refresh));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load AI credits.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const balance = data?.balance;
  // Green normally, amber/red as the balance runs low (thresholds are for a ~$9 top-up).
  const tone = balance === undefined ? t.textMuted : balance < 1 ? t.red : balance < 3 ? t.amber : t.green;
  const usedPct = data?.totalCredits ? Math.min(100, ((data.totalUsage ?? 0) / data.totalCredits) * 100) : null;

  const Row = ({ label, value }: { label: string; value: string }) => (
    <div className="flex justify-between text-xs" style={{ color: t.textMuted }}>
      <span>{label}</span>
      <span style={{ fontFamily: FONT_MONO, color: t.text }}>{value}</span>
    </div>
  );

  return (
    <div className="flex flex-col gap-5">
      <Card t={t}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 16 }}>AI Credits (OpenRouter)</h2>
            <p className="mt-1 text-xs" style={{ color: t.textMuted }}>
              Money left for the &quot;Ask AI&quot; explanations. Updated {data ? new Date(data.generatedAt).toLocaleTimeString() : "\u2026"}
              {data?.cached ? " (cached 1 min)" : ""}.
            </p>
          </div>
          <Btn t={t} variant="ghost" icon={RefreshCw} spin={loading} onClick={() => load(true)} disabled={loading}>
            Refresh
          </Btn>
        </div>
      </Card>

      {error && (
        <Card t={t}>
          <p className="flex items-start gap-2 text-xs" style={{ color: t.red }}>
            <AlertTriangle size={14} className="mt-0.5 shrink-0" /> {error}
          </p>
        </Card>
      )}
      {loading && !data && <div className="py-16 text-center"><Spinner t={t} size={24} label={"Loading balance\u2026"} /></div>}

      {data && (
        <>
          <Card t={t}>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
              <Wallet size={13} /> Balance left
            </div>
            <div className="mt-2" style={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 36, color: tone }}>
              {balance === undefined ? "Unknown" : usd(balance)}
            </div>
            {usedPct !== null && (
              <div className="mt-3">
                <div className="h-2.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: t.surfaceAlt }}>
                  <div className="h-full rounded-full" style={{ width: `${usedPct}%`, backgroundColor: tone }} />
                </div>
                <div className="mt-2 flex justify-between text-xs" style={{ color: t.textMuted }}>
                  <span>{usd(data.totalUsage, 4)} used</span>
                  <span>of {usd(data.totalCredits)} added ({usedPct.toFixed(1)}%)</span>
                </div>
              </div>
            )}
            {balance === undefined && (
              <p className="mt-2 text-xs" style={{ color: t.textFaint }}>
                OpenRouter did not give an account balance for this key. Add OPENROUTER_MANAGEMENT_KEY in Vercel
                (create one at openrouter.ai/settings/management-keys) and redeploy.
              </p>
            )}
            {balance !== undefined && data.creditsError === undefined && balance < 1 && (
              <p className="mt-2 text-xs" style={{ color: t.red }}>
                Running low. When it hits $0 the AI falls back to free models (slower, less reliable). Add credits at openrouter.ai/credits.
              </p>
            )}
          </Card>

          {data.key && (
            <Card t={t}>
              <div className="text-xs font-bold uppercase tracking-wider" style={{ color: t.textFaint }}>
                Spending by this API key{data.key.label ? ` (${data.key.label})` : ""}
              </div>
              <div className="mt-3 flex flex-col gap-1.5">
                <Row label="Today" value={usd(data.key.usageDaily, 4)} />
                <Row label="This week" value={usd(data.key.usageWeekly, 4)} />
                <Row label="This month" value={usd(data.key.usageMonthly, 4)} />
                <Row label="All time" value={usd(data.key.usage, 4)} />
                {data.key.limit !== null && <Row label="Key spending limit" value={usd(data.key.limit)} />}
              </div>
            </Card>
          )}

          {(data.creditsError || data.keyError) && (
            <Card t={t}>
              <p className="text-[11px]" style={{ color: t.textFaint }}>
                {data.creditsError && <>Balance lookup: {data.creditsError}. </>}
                {data.keyError && <>Key lookup: {data.keyError}.</>}
              </p>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
