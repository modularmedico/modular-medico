import { useEffect, useState } from "react";
import { Tag, Save, RotateCcw, CheckCircle2, AlertTriangle } from "lucide-react";
import Card from "../Card";
import Btn from "../Btn";
import { THEME, FONT_DISPLAY, FONT_MONO } from "../../theme";
import { useAppStore } from "../../store/useAppStore";
import { DEFAULT_OFFER, OFFER_LIMITS, fillPrice, type OfferConfig } from "../../data/offer";
import { subscribeOffer, saveOffer } from "../../services/offer";

/**
 * Admin > Change Price.
 * One price + the wording above it. Saved to `settings/offer`; Home, the promo popup, the
 * paywall, the paid-test popup and the locked-block screen all read it live.
 */
export default function OfferPriceManager() {
  const isDark = useAppStore((s) => s.isDark);
  const t = isDark ? THEME.dark : THEME.light;

  const [saved, setSaved] = useState<OfferConfig>(DEFAULT_OFFER);
  const [price, setPrice] = useState(String(DEFAULT_OFFER.price));
  const [headline, setHeadline] = useState(DEFAULT_OFFER.headline);
  const [subline, setSubline] = useState(DEFAULT_OFFER.subline);
  const [popupTitle, setPopupTitle] = useState(DEFAULT_OFFER.popupTitle);
  const [badge, setBadge] = useState(DEFAULT_OFFER.badge);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Load the saved values once; don't overwrite what the admin is typing on later snapshots.
  useEffect(
    () =>
      subscribeOffer((cfg) => {
        setSaved(cfg);
        setLoaded((was) => {
          if (!was) {
            setPrice(String(cfg.price));
            setHeadline(cfg.headline);
            setSubline(cfg.subline);
            setPopupTitle(cfg.popupTitle);
            setBadge(cfg.badge);
          }
          return true;
        });
      }),
    []
  );

  const priceNum = Number(price);
  const priceValid = Number.isFinite(priceNum) && priceNum >= OFFER_LIMITS.minPrice && priceNum <= OFFER_LIMITS.maxPrice;
  const dirty =
    priceValid &&
    (Math.round(priceNum) !== saved.price || headline.trim() !== saved.headline || subline.trim() !== saved.subline || popupTitle.trim() !== saved.popupTitle || badge.trim() !== saved.badge);
  const textsValid = headline.trim() && subline.trim() && popupTitle.trim() && badge.trim();

  const save = async () => {
    setMsg(null);
    if (!priceValid) return setMsg({ ok: false, text: `Enter a whole price between ${OFFER_LIMITS.minPrice} and ${OFFER_LIMITS.maxPrice}.` });
    if (!textsValid) return setMsg({ ok: false, text: "The headline, description and popup title can't be empty." });
    setBusy(true);
    try {
      await saveOffer({ price: priceNum, headline, subline, popupTitle, badge });
      setMsg({ ok: true, text: "Saved — the new price and description are now live everywhere." });
    } catch (e) {
      console.warn("Save offer failed:", e);
      setMsg({ ok: false, text: "Couldn't save. Make sure you're signed in as admin and try again." });
    } finally {
      setBusy(false);
    }
  };

  const resetDefaults = () => {
    setPrice(String(DEFAULT_OFFER.price));
    setHeadline(DEFAULT_OFFER.headline);
    setSubline(DEFAULT_OFFER.subline);
    setPopupTitle(DEFAULT_OFFER.popupTitle);
    setBadge(DEFAULT_OFFER.badge);
    setMsg(null);
  };

  const pv = priceValid ? Math.round(priceNum) : saved.price;
  const input = "w-full rounded-xl px-4 py-3 text-sm outline-none";
  const inputStyle = { backgroundColor: t.surfaceAlt, border: `1.5px solid ${t.border}`, color: t.text };
  const label = "mb-1 block text-xs font-bold";

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <div>
        <h2 className="flex items-center gap-2" style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 20 }}>
          <Tag size={18} color={t.gold} /> Change Price
        </h2>
        <p style={{ color: t.textMuted, fontSize: 13, marginTop: 4 }}>
          One price, shown everywhere: the Home button, the promo popup, the paywall, the paid-test popup and the locked-block screen.
        </p>
      </div>

      <Card t={t} className="flex flex-col gap-4">
        <div>
          <label className={label} style={{ color: t.textFaint }}>Price (PKR)</label>
          <input
            inputMode="numeric"
            value={price}
            onChange={(e) => setPrice(e.target.value.replace(/[^0-9]/g, ""))}
            className={input}
            style={{ ...inputStyle, fontFamily: FONT_MONO }}
          />
        </div>

        <div>
          <label className={label} style={{ color: t.textFaint }}>Headline (button on Home)</label>
          <input value={headline} maxLength={OFFER_LIMITS.maxText} onChange={(e) => setHeadline(e.target.value)} className={input} style={inputStyle} />
        </div>

        <div>
          <label className={label} style={{ color: t.textFaint }}>Description (the line above/under the price)</label>
          <textarea value={subline} maxLength={OFFER_LIMITS.maxText} rows={2} onChange={(e) => setSubline(e.target.value)} className={input} style={inputStyle} />
        </div>

        <div>
          <label className={label} style={{ color: t.textFaint }}>Popup title</label>
          <input value={popupTitle} maxLength={OFFER_LIMITS.maxText} onChange={(e) => setPopupTitle(e.target.value)} className={input} style={inputStyle} />
        </div>

        <div>
          <label className={label} style={{ color: t.textFaint }}>Paywall badge (gold tag on the Full MBBS Access card)</label>
          <input value={badge} maxLength={OFFER_LIMITS.maxText} onChange={(e) => setBadge(e.target.value)} className={input} style={inputStyle} />
        </div>

        <p style={{ color: t.textFaint, fontSize: 11.5, lineHeight: 1.5 }}>
          Tip: write <b style={{ fontFamily: FONT_MONO }}>{"{price}"}</b> in any text and it's replaced by the price above, so the wording and the price never get out of sync.
        </p>

        {msg && (
          <div
            className="flex items-start gap-2 rounded-xl p-3 text-xs"
            style={{ backgroundColor: `${msg.ok ? t.green : t.red}18`, color: msg.ok ? t.green : t.red, lineHeight: 1.4 }}
          >
            {msg.ok ? <CheckCircle2 size={15} className="mt-0.5 shrink-0" /> : <AlertTriangle size={15} className="mt-0.5 shrink-0" />}
            <span>{msg.text}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Btn t={t} icon={Save} disabled={busy || !dirty || !loaded} onClick={save}>
            {busy ? "Saving…" : "Save changes"}
          </Btn>
          <Btn t={t} variant="ghost" icon={RotateCcw} onClick={resetDefaults}>
            Reset to defaults
          </Btn>
        </div>
      </Card>

      <Card t={t} className="flex flex-col gap-1.5">
        <span style={{ color: t.textFaint, fontSize: 11, fontFamily: FONT_MONO, letterSpacing: 1 }}>PREVIEW</span>
        <p style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 15 }}>{fillPrice(headline, pv)}</p>
        <p style={{ color: t.textMuted, fontSize: 12.5 }}>{fillPrice(subline, pv)}</p>
        <p style={{ color: t.gold, fontSize: 12, fontWeight: 700 }}>Paywall badge: {fillPrice(badge, pv)}</p>
        <p style={{ color: t.textFaint, fontSize: 12 }}>Popup: {fillPrice(popupTitle, pv)} · Just PKR {pv}</p>
      </Card>
    </div>
  );
}
