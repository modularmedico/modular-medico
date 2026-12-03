import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "../firebase";
import { DEFAULT_OFFER, sanitizeOffer, type OfferConfig } from "../data/offer";

const LOCAL_KEY = "modular_medico_offer_config";

function readLocal(): OfferConfig | null {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) return sanitizeOffer(JSON.parse(raw));
  } catch {
    // ignore
  }
  return null;
}

function writeLocal(cfg: OfferConfig) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

/** Last known offer (cached copy, else the defaults) — lets the UI paint instantly. */
export const getCachedOffer = (): OfferConfig => readLocal() ?? DEFAULT_OFFER;

/** Live price + description. Public read (settings/* is world-readable in firestore.rules). */
export function subscribeOffer(cb: (cfg: OfferConfig) => void) {
  return onSnapshot(
    doc(db, "settings", "offer"),
    (snap) => {
      const cfg = snap.exists() ? sanitizeOffer(snap.data()) : DEFAULT_OFFER;
      writeLocal(cfg);
      cb(cfg);
    },
    (err) => {
      console.warn("Firestore offer fallback:", err.message);
      cb(getCachedOffer());
    }
  );
}

/** Admin action: change the price and wording everywhere at once. */
export async function saveOffer(cfg: OfferConfig): Promise<OfferConfig> {
  const clean = sanitizeOffer(cfg);
  await setDoc(doc(db, "settings", "offer"), { ...clean, updatedAt: Date.now() });
  writeLocal(clean);
  return clean;
}
