import { getFirebaseAuth } from "../firebase";

export interface OpenRouterCredits {
  generatedAt: string;
  cached?: boolean;
  /** Credits left in USD (purchased minus used, or the key's remaining spending limit). */
  balance?: number;
  totalCredits?: number;
  totalUsage?: number;
  creditsError?: string;
  keyError?: string;
  key?: {
    label: string | null;
    usage: number | null;
    limit: number | null;
    limitRemaining: number | null;
    usageDaily: number | null;
    usageWeekly: number | null;
    usageMonthly: number | null;
    isFreeTier: boolean;
  };
}

/** Admin-only: asks the server (api/openrouter-credits.js) how much OpenRouter credit is left. */
export async function fetchOpenRouterCredits(refresh = false): Promise<OpenRouterCredits> {
  const user = getFirebaseAuth().currentUser;
  if (!user) throw new Error("Sign in as an admin to view AI credits.");
  const token = await user.getIdToken();
  const res = await fetch(`/api/openrouter-credits${refresh ? "?refresh=1" : ""}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `Request failed (${res.status})`);
  return body as OpenRouterCredits;
}
