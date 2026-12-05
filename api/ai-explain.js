// Vercel serverless function: POST /api/ai-explain
// Takes a practice question + which "explain mode" the student picked, and asks a
// free OpenRouter model to answer. The OpenRouter API key lives only in the
// server environment (OPENROUTER_API_KEY on Vercel) and is never sent to the browser.

// ---------------------------------------------------------------------------------------------
// Model strategy (credit-friendly)
// 1. PAID_MODELS are very cheap, reliable models tried ONE AT A TIME (never raced in parallel,
//    because every parallel call on a paid model would be billed). Roughly $0.0002 per
//    explanation, so a $9 top-up lasts tens of thousands of requests. Verify current prices at
//    https://openrouter.ai/models - set OPENROUTER_MODEL in Vercel to pin a different one.
// 2. If every paid model fails (credits ran out, outage), we fall back to OpenRouter's free
//    models so the feature keeps working, just slower / less reliably.
// ---------------------------------------------------------------------------------------------
const PAID_MODELS = [
  "google/gemini-2.5-flash-lite",
  "openai/gpt-4.1-nano",
  "openai/gpt-4o-mini",
  "meta-llama/llama-3.3-70b-instruct",
];

// Free safety net, used only after the paid models fail.
const FALLBACK_FREE_MODELS = [
  "meta-llama/llama-3.3-70b-instruct:free",
  "google/gemma-3-12b-it:free",
  "mistralai/mistral-small-3.2-24b-instruct:free",
  "deepseek/deepseek-chat-v3.1:free",
  "openai/gpt-oss-20b:free",
  "qwen/qwen3-235b-a22b:free",
];

// Model-name fragments associated with "thinking"/reasoning-style models, which are
// more prone to spilling their chain-of-thought into the response body. We try them last.
const REASONING_MODEL_HINTS = ["think", "reasoning", "r1", "qwq", "o1", "o3"];

const MODE_INSTRUCTIONS = {
  simple:
    "Explain the TRUE correct answer to this medical question in very simple, plain words, " +
    "as if teaching a confused first-year student. Avoid jargon; define any medical term " +
    "you must use. Keep it short: 4-6 sentences.",
  analogy:
    "Explain the TRUE correct answer to this medical question using one clear, vivid real-world " +
    "analogy that makes the underlying mechanism easy to picture. Explicitly connect the " +
    "analogy back to the real medical concept at the end. Keep it short: 4-6 sentences.",
  mnemonic:
    "Create one or two short, memorable mnemonics (an acronym, acrostic, or memory phrase) " +
    "that help a medical student recall the key fact(s) needed to answer this question. " +
    "Spell out exactly what each letter or word in the mnemonic stands for. Keep it focused.",
  depth:
    "Give a thorough, in-depth explanation of this medical question: the TRUE correct answer, the " +
    "underlying mechanism or pathophysiology, why each other option is wrong, and any " +
    "clinically relevant exam pearls. Organize it into short plain-text sections aimed at a " +
    "medical student preparing for exams.",
};

// Paid models answer fast, so they are tried sequentially with a short timeout each. The free
// pool is flaky, so there we race a small batch in parallel (free calls cost nothing).
// Worst case stays under the 30s maxDuration in vercel.json.
const PAID_TIMEOUT_MS = 9000;
const WAVE_SIZE = 3;
const WAVE_TIMEOUT_MS = 8000;
// Hard budget: we must answer (even with an error) before the platform's 30s limit kills the
// function, otherwise the browser only sees a bare, unexplained "HTTP 502".
const TOTAL_BUDGET_MS = 24000;

export default async function handler(req, res) {
  try {
    await handleRequest(req, res);
  } catch (e) {
    console.error("ai-explain crashed:", e);
    if (!res.headersSent) {
      res.status(502).json({ error: `The AI service hit an internal error (${e && e.message ? e.message : "unknown"}). Please try again.` });
    }
  }
}

async function handleRequest(req, res) {
  const startedAt = Date.now();
  // Diagnostic: open /api/ai-explain in a browser (GET) to see what's wrong. Never reveals the key.
  if (req.method === "GET") {
    const key = process.env.OPENROUTER_API_KEY;
    const report = { endpointDeployed: true, keySet: Boolean(key), keyValid: null, freeModelsFound: null, paidModels: PAID_MODELS, pinnedModel: process.env.OPENROUTER_MODEL || null };
    if (key) {
      try {
        const k = await fetch("https://openrouter.ai/api/v1/auth/key", { headers: { Authorization: `Bearer ${key}` } });
        report.keyValid = k.ok;
        report.keyCheckStatus = k.status;
      } catch (e) {
        report.keyCheckError = e && e.message ? e.message : "request failed";
      }
      report.freeModelsFound = (await getModelCandidates(key)).length;
    } else {
      report.hint = "OPENROUTER_API_KEY is not set for this deployment. Add it in Vercel > Settings > Environment Variables (Production), then redeploy.";
    }
    res.status(200).json(report);
    return;
  }

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    res.status(500).json({
      error: "The server is missing OPENROUTER_API_KEY. Add your OpenRouter key to the project's Environment Variables in Vercel, then redeploy.",
    });
    return;
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }
  const { question, options, correctAnswer, userAnswer, explanation, mode } = body || {};

  if (!question || !mode || !MODE_INSTRUCTIONS[mode]) {
    res.status(400).json({ error: "Request must include a question and a valid mode." });
    return;
  }

  const optionsList = Array.isArray(options)
    ? options.map((opt, i) => `${String.fromCharCode(65 + i)}. ${opt}`).join("\n")
    : "";
  const letterOf = (text) => {
    const i = Array.isArray(options) ? options.findIndex((o) => o === text) : -1;
    return i >= 0 ? String.fromCharCode(65 + i) : "";
  };
  const markedLetter = letterOf(correctAnswer);

  // The stored answer key is only a hint: question banks contain wrong keys, and options may have
  // been shuffled. The model must decide the right answer itself from medical knowledge.
  const userPrompt = [
    `Question: ${question}`,
    optionsList && `Options:\n${optionsList}`,
    correctAnswer && `Answer key stored in the question bank (UNVERIFIED, may be wrong): ${markedLetter ? `${markedLetter}. ` : ""}${correctAnswer}`,
    userAnswer && `Option the student picked: ${letterOf(userAnswer) ? `${letterOf(userAnswer)}. ` : ""}${userAnswer}`,
    explanation && `Existing brief explanation (UNVERIFIED, may be wrong): ${explanation}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const hasOptions = Array.isArray(options) && options.length > 1;
  const systemPrompt =
    `You are a friendly, encouraging medical school tutor helping a student understand an MCQ ` +
    `they just practiced.\n\n` +
    `ACCURACY RULE (most important): the answer key and existing explanation you are given come ` +
    `from a question bank that sometimes contains mistakes. Do NOT trust them. Work out the ` +
    `correct answer yourself from standard, current medical knowledge (textbook consensus), ` +
    `then explain THAT answer. If your answer differs from the stored key, go with your own ` +
    `answer and never defend the stored key.\n\n` +
    `TASK: ${MODE_INSTRUCTIONS[mode]}\n\n` +
    (hasOptions
      ? `Output format: the VERY FIRST line must be exactly "ANSWER: X" where X is the single ` +
        `letter of the option you determined to be correct (for example "ANSWER: C"). Then a blank ` +
        `line, then the explanation. In the explanation refer to options by their TEXT, never by ` +
        `letter, because the option order is shuffled for each student.\n\n`
      : "") +
    `Critical output rules: besides the ANSWER line, reply with ONLY the final explanation itself. ` +
    `Do not show your reasoning, planning, or thinking process. Do not include meta-commentary ` +
    `such as "Here's a thinking process", "Let me analyze this", numbered analysis steps, or ` +
    `any restatement of these instructions. Do not use <think> tags. Speak straight to the student. ` +
    `Respond in plain text only - no markdown symbols like asterisks, hashes, or bullet dashes.`;

  const apiKeyHeaders = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`,
    "HTTP-Referer": "https://modular-medico.vercel.app",
    "X-Title": "Modular Medico - AI Explain",
  };

  // Calls one model; resolves with the cleaned answer, or rejects with a short reason.
  const callModel = async (model, signal) => {
    const send = (withReasoning) =>
      fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: apiKeyHeaders,
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          // Low temperature = more reliable answer-picking; mnemonics can be a bit more creative.
          temperature: mode === "mnemonic" ? 0.7 : 0.2,
          max_tokens: mode === "depth" ? 700 : 380,
          // Among providers serving this model, use the cheapest one.
          provider: { sort: "price" },
          // Ask OpenRouter to strip chain-of-thought tokens so only the final answer comes back.
          ...(withReasoning ? { reasoning: { exclude: true } } : {}),
        }),
        signal,
      });

    let r = await send(true);
    if (r.status === 400) r = await send(false); // some providers reject the reasoning option
    if (!r.ok) {
      let detail = "";
      try {
        const e = await r.json();
        detail = e?.error?.metadata?.raw || e?.error?.message || "";
      } catch {
        /* no JSON body */
      }
      throw new Error(`${model}: HTTP ${r.status}${detail ? ` - ${String(detail).slice(0, 140)}` : ""}`);
    }

    const data = await r.json();
    const raw = data?.choices?.[0]?.message?.content?.trim();
    let text = raw ? cleanExplanation(raw) : "";
    if (!text) throw new Error(`${model}: empty response`);

    // Pull out the model's own verdict ("ANSWER: C") and drop that line from the visible text.
    let modelLetter = "";
    const m = /^\s*ANSWER\s*[:\-]\s*\(?([A-Za-z])\)?\.?[^\n]*\n?/i.exec(text);
    if (m) {
      modelLetter = m[1].toUpperCase();
      text = text.slice(m[0].length).trim();
    }
    if (!text) throw new Error(`${model}: empty response`);
    if (looksLikeLeakedReasoning(text)) throw new Error(`${model}: response looked like leaked reasoning`);

    // If the AI disagrees with the stored key, say so up front so the student is not misled.
    const optionCount = Array.isArray(options) ? options.length : 0;
    const idx = modelLetter ? modelLetter.charCodeAt(0) - 65 : -1;
    if (idx >= 0 && idx < optionCount && modelLetter !== markedLetter) {
      text =
        `Heads up: the answer marked in this question looks incorrect. ` +
        `The correct answer is: ${options[idx]}\n\n` +
        text;
    }
    return { answer: text, model, keyDisagreement: idx >= 0 && idx < optionCount && modelLetter !== markedLetter };
  };

  // OPENROUTER_MODEL (optional env var) pins a preferred model, tried first.
  const pinned = (process.env.OPENROUTER_MODEL || "").trim();
  const paidOrder = pinned ? [pinned, ...PAID_MODELS.filter((m) => m !== pinned)] : PAID_MODELS;

  const failures = [];

  // Phase 1: paid models, strictly one at a time so a request is never billed twice.
  for (const model of paidOrder) {
    const remaining = TOTAL_BUDGET_MS - (Date.now() - startedAt);
    if (remaining < 4000) break;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.min(PAID_TIMEOUT_MS, remaining));
    try {
      const result = await callModel(model, controller.signal);
      res.status(200).json(result);
      return;
    } catch (e) {
      failures.push(e && e.message ? e.message : `${model}: request failed`);
      // Out of credits / bad key: no point trying more paid models, go straight to free ones.
      if (/HTTP (401|402|403)/.test(failures[failures.length - 1])) break;
    } finally {
      clearTimeout(timer);
    }
  }

  // Phase 2: free models as a fallback, raced in small parallel waves (free = no cost).
  const freeOrder = await getModelCandidates(apiKey);
  for (let wave = 0; wave < 2; wave++) {
    const batch = freeOrder.slice(wave * WAVE_SIZE, (wave + 1) * WAVE_SIZE);
    if (batch.length === 0) break;
    const remaining = TOTAL_BUDGET_MS - (Date.now() - startedAt);
    if (remaining < 3000) break;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.min(WAVE_TIMEOUT_MS, remaining));
    try {
      const winner = await Promise.any(
        batch.map((m) =>
          callModel(m, controller.signal).catch((e) => {
            failures.push(e && e.message ? e.message : `${m}: request failed`);
            throw e;
          })
        )
      );
      controller.abort(); // cancel the slower models in this wave
      res.status(200).json(winner);
      return;
    } catch {
      /* every model in this wave failed - try the next wave */
    } finally {
      clearTimeout(timer);
    }
  }

  const authProblem = failures.some((f) => /HTTP (401|403)/.test(f));
  const creditProblem = failures.some((f) => /HTTP 402/.test(f));
  const policyProblem = failures.some((f) => /data policy|no endpoints found/i.test(f));
  const message = policyProblem
    ? "OpenRouter blocked the free models because of your privacy settings. Open openrouter.ai/settings/privacy and enable the free-endpoints / model-training option, then try again."
    : authProblem
    ? "The OpenRouter API key was rejected (HTTP 401/403). Check OPENROUTER_API_KEY in Vercel and redeploy."
    : creditProblem
    ? "The OpenRouter account is out of credits (HTTP 402) and the free models are busy. Add credits at openrouter.ai/credits or try again in a moment."
    : "The AI models are busy or rate-limited right now. Please try again in a moment.";
  res.status(502).json({ error: `${message} (${failures.slice(-3).join("; ") || "no models available"})` });
}

/**
 * Strips common chain-of-thought wrappers a model might emit despite instructions
 * (e.g. <think>...</think> blocks some providers include inline in `content`).
 * If a closing think tag is found, everything up to and including it is dropped.
 */
function cleanExplanation(text) {
  let cleaned = text;
  const lastThinkClose = cleaned.toLowerCase().lastIndexOf("</think>");
  if (lastThinkClose !== -1) {
    cleaned = cleaned.slice(lastThinkClose + "</think>".length);
  }
  cleaned = cleaned.replace(/<\/?think[^>]*>/gi, "");
  return cleaned.trim();
}

/**
 * Heuristic check for a response that still looks like exposed reasoning rather
 * than a clean final answer (numbered meta-analysis steps, "thinking process"
 * preambles, etc.). If this trips, we treat the attempt as failed and move on
 * to the next model rather than showing raw reasoning to the student.
 */
function looksLikeLeakedReasoning(text) {
  const lower = text.toLowerCase();
  const startsWithMeta = /^(okay,?\s|here'?s\s(a|my)\s(thinking|thought)|let me think|let'?s think|first,?\s+i\s+need\s+to)/i.test(text.trim());
  if (startsWithMeta) return true;
  if (lower.includes("thinking process") || lower.includes("analyze user") || lower.includes("user request")) return true;
  // Numbered bold-header steps like "1. **Analyze...**" or "2. **Deconstruct...**"
  const numberedHeaders = text.match(/^\s*\d+\.\s+\*\*/gm);
  if (numberedHeaders && numberedHeaders.length >= 2) return true;
  return false;
}

/**
 * Builds the ordered list of free model IDs to attempt. Prefers models currently
 * marked $0 on OpenRouter's live catalog (since the free lineup rotates), and
 * falls back to a hand-picked list if that lookup fails for any reason. Plain
 * instruct models are tried before "thinking"/reasoning-style models.
 */
async function getModelCandidates(apiKey) {
  let ids = FALLBACK_FREE_MODELS;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const r = await fetch("https://openrouter.ai/api/v1/models", {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (r.ok) {
      const data = await r.json();
      const liveFreeIds = (data?.data || [])
        .filter((m) => m?.pricing?.prompt === "0" && m?.pricing?.completion === "0")
        .map((m) => m.id)
        .filter((id) => typeof id === "string" && id.endsWith(":free"));

      if (liveFreeIds.length > 0) {
        // Known-good models that are currently live go first; the rest of the live free pool follows.
        const live = new Set(liveFreeIds);
        ids = Array.from(new Set([...FALLBACK_FREE_MODELS.filter((m) => live.has(m)), ...liveFreeIds, ...FALLBACK_FREE_MODELS]));
      }
    }
  } catch {
    /* live catalog lookup failed — use the hand-picked fallback list */
  }

  const isReasoningModel = (id) => REASONING_MODEL_HINTS.some((hint) => id.toLowerCase().includes(hint));
  const plain = ids.filter((id) => !isReasoningModel(id));
  const reasoning = ids.filter(isReasoningModel);
  return [...plain, ...reasoning];
}
