import { useSyncExternalStore } from "react";
import { fillPrice, type OfferConfig } from "../data/offer";
import { getCachedOffer, subscribeOffer } from "../services/offer";

// One shared Firestore listener for the whole app, however many components use the offer.
let current: OfferConfig = getCachedOffer();
const listeners = new Set<() => void>();
let started = false;

function start() {
  if (started) return;
  started = true;
  subscribeOffer((cfg) => {
    if (JSON.stringify(cfg) === JSON.stringify(current)) return;
    current = cfg;
    listeners.forEach((l) => l());
  });
}

function subscribe(l: () => void) {
  start();
  listeners.add(l);
  return () => listeners.delete(l);
}

/**
 * The current offer: price + texts with `{price}` already filled in, so every screen shows the
 * same number the moment an admin changes it in Admin > Change Price.
 */
export function useOffer() {
  const cfg = useSyncExternalStore(subscribe, () => current, () => current);
  const price = cfg.price;
  return {
    price,
    headline: fillPrice(cfg.headline, price),
    subline: fillPrice(cfg.subline, price),
    popupTitle: fillPrice(cfg.popupTitle, price),
    badge: fillPrice(cfg.badge, price),
    whatsappText: `Hi! I'd like to get Block 1, 2 & 3 for PKR ${price}.`,
  };
}
