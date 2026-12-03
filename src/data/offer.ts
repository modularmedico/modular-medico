// Single source of truth for the launch offer copy + price.
// The live values come from Firestore (`settings/offer`, edited in Admin > Change Price) via
// `useOffer()`. The constants below are only the DEFAULTS used before an admin has saved anything
// (or while offline). Use `{price}` inside any text to insert the current price automatically.

export const OFFER_PRICE = 499;

/** Main CTA on Home / paywall surfaces. */
export const OFFER_CTA = "Get Blocks 1, 2 & 3 for just PKR {price}";

/** Supporting line under the CTA. */
export const OFFER_SUBLINE = "One-time payment · Full access to Blocks 1, 2 & 3";

/** Popup heading. */
export const OFFER_POPUP_TITLE = "Get Block 1, 2 & 3";

/** Gold badge on the paywall card. */
export const OFFER_BADGE = "Blocks 1, 2 & 3 · PKR {price}";

/** Plain secondary CTA. */
export const START_PRACTICE_CTA = "Start Practice";

export interface OfferConfig {
  /** Price in PKR, shown everywhere. */
  price: number;
  /** Button text on Home. */
  headline: string;
  /** Description line shown under the Home button. */
  subline: string;
  /** Heading of the promo popup. */
  popupTitle: string;
  /** Gold badge on the paywall card. */
  badge: string;
}

export const DEFAULT_OFFER: OfferConfig = {
  price: OFFER_PRICE,
  headline: OFFER_CTA,
  subline: OFFER_SUBLINE,
  popupTitle: OFFER_POPUP_TITLE,
  badge: OFFER_BADGE,
};

export const OFFER_LIMITS = { minPrice: 1, maxPrice: 1_000_000, maxText: 160 };

/** Replaces every `{price}` in a text with the current price. */
export const fillPrice = (text: string, price: number) => text.replace(/\{price\}/gi, String(price));

/** Cleans anything read from Firestore/localStorage into a safe OfferConfig (falls back per field). */
export function sanitizeOffer(raw: unknown): OfferConfig {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof OfferConfig, unknown>>;
  const price = Number(r.price);
  const text = (v: unknown, fallback: string) =>
    typeof v === "string" && v.trim() ? v.trim().slice(0, OFFER_LIMITS.maxText) : fallback;
  return {
    price:
      Number.isFinite(price) && price >= OFFER_LIMITS.minPrice && price <= OFFER_LIMITS.maxPrice
        ? Math.round(price)
        : DEFAULT_OFFER.price,
    headline: text(r.headline, DEFAULT_OFFER.headline),
    subline: text(r.subline, DEFAULT_OFFER.subline),
    popupTitle: text(r.popupTitle, DEFAULT_OFFER.popupTitle),
    badge: text(r.badge, DEFAULT_OFFER.badge),
  };
}
