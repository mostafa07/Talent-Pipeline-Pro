import { openai } from "@workspace/integrations-openai-ai-server";

type ChatCompletionCreateParams = Parameters<
  typeof openai.chat.completions.create
>[0];

const MODEL = "gpt-5.4";

const DEFAULT_TIMEOUT_MS = 45_000;
const DEFAULT_MAX_RETRIES = 2;

export type AiErrorKind = "timeout" | "unavailable" | "empty" | "unparseable";

export class AiError extends Error {
  readonly kind: AiErrorKind;
  constructor(message: string, kind: AiErrorKind = "unavailable") {
    super(message);
    this.name = "AiError";
    this.kind = kind;
  }
}

function stripFences(raw: string): string {
  return raw
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();
}

function isTimeoutError(err: unknown): boolean {
  if (err instanceof Error) {
    if (err.name === "APITimeoutError" || err.name === "AbortError") return true;
    if (/timed?\s*out|timeout|aborted|etimedout/i.test(err.message)) return true;
  }
  return false;
}

/** Default seed used for deterministic completions so repeat runs are stable. */
const DEFAULT_SEED = 42;

export interface CompletionOptions {
  /** Per-request timeout in milliseconds. */
  timeoutMs?: number;
  /** Number of automatic retries the OpenAI client performs on transient errors. */
  maxRetries?: number;
  /**
   * Opt-in deterministic generation: pins a fixed seed and the lowest
   * temperature so repeat runs on identical input stay stable. If the model
   * rejects either parameter, the call falls back to progressively fewer
   * pinned settings instead of failing.
   */
  deterministic?: boolean;
  /** Fixed seed to pin when {@link CompletionOptions.deterministic} is set. */
  seed?: number;
}

/**
 * Whether an error looks like the model rejecting a request parameter (e.g. a
 * reasoning model that does not accept `temperature` or `seed`). Used to decide
 * whether it is safe to retry with fewer pinned settings.
 */
function isUnsupportedParamError(err: unknown): boolean {
  const status =
    typeof err === "object" && err !== null && "status" in err
      ? (err as { status?: unknown }).status
      : undefined;
  const message = err instanceof Error ? err.message : String(err);
  if (status !== 400 && status !== 422) return false;
  return /unsupported|not supported|unknown|unrecognized|invalid|does not support|temperature|seed/i.test(
    message,
  );
}

export async function jsonCompletion<T>(
  system: string,
  user: string,
  options: CompletionOptions = {},
): Promise<T> {
  const {
    timeoutMs = DEFAULT_TIMEOUT_MS,
    maxRetries = DEFAULT_MAX_RETRIES,
    deterministic = false,
    seed = DEFAULT_SEED,
  } = options;

  const baseParams: ChatCompletionCreateParams = {
    model: MODEL,
    max_completion_tokens: 8192,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  };

  // Most deterministic settings first; fall back to fewer pinned params only if
  // the model rejects them so a picky reasoning model still succeeds.
  const attempts: ChatCompletionCreateParams[] = deterministic
    ? [{ ...baseParams, seed, temperature: 0 }, { ...baseParams, seed }, baseParams]
    : [baseParams];

  let raw = "";
  try {
    let lastErr: unknown;
    let done = false;
    for (let i = 0; i < attempts.length; i++) {
      try {
        const completion = await openai.chat.completions.create(attempts[i], {
          timeout: timeoutMs,
          maxRetries,
        });
        // We never request streaming, so the response is a ChatCompletion.
        raw =
          "choices" in completion
            ? (completion.choices[0]?.message?.content?.trim() ?? "")
            : "";
        done = true;
        break;
      } catch (err) {
        lastErr = err;
        const isLast = i === attempts.length - 1;
        if (isLast || !isUnsupportedParamError(err)) throw err;
      }
    }
    if (!done && lastErr) throw lastErr;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new AiError(
      `AI request failed: ${message}`,
      isTimeoutError(err) ? "timeout" : "unavailable",
    );
  }

  if (!raw) {
    throw new AiError("AI returned an empty response", "empty");
  }

  try {
    return JSON.parse(stripFences(raw)) as T;
  } catch {
    throw new AiError("AI returned an unparseable response", "unparseable");
  }
}

/**
 * Map a user-facing, feature-specific message for an AI failure. Distinguishes
 * a slow/timed-out service from one that can't be reached so users get a clear,
 * actionable message instead of a generic 502.
 */
export function aiUnavailableMessage(feature: string, err: unknown): string {
  if (err instanceof AiError && err.kind === "timeout") {
    return `${feature} is taking longer than expected because the AI service is slow right now. Please try again in a moment.`;
  }
  return `${feature} is temporarily unavailable because the AI service can't be reached right now. Please try again shortly.`;
}

/** HTTP status to use for an AI failure: 504 for timeouts, 502 otherwise. */
export function aiErrorStatus(err: unknown): number {
  return err instanceof AiError && err.kind === "timeout" ? 504 : 502;
}

export function chunk<T>(items: T[], size: number): T[][] {
  if (size <= 0) return items.length > 0 ? [items] : [];
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}

/**
 * Run an async mapper over items with bounded concurrency, never rejecting.
 * Each result is reported via Promise.allSettled-style entries so callers can
 * keep successful results and degrade gracefully on partial failure.
 */
export async function mapSettledWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<PromiseSettledResult<R>[]> {
  const results = new Array<PromiseSettledResult<R>>(items.length);
  let cursor = 0;
  const workerCount = Math.max(1, Math.min(concurrency, items.length));
  const workers = Array.from({ length: workerCount }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      try {
        results[index] = { status: "fulfilled", value: await fn(items[index], index) };
      } catch (reason) {
        results[index] = { status: "rejected", reason };
      }
    }
  });
  await Promise.all(workers);
  return results;
}

export function clampScore(value: unknown, fallback = 0): number {
  if (typeof value !== "number" || Number.isNaN(value)) return fallback;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim())
    .filter(Boolean);
}
