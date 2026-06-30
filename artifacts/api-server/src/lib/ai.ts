import { openai } from "@workspace/integrations-openai-ai-server";

const MODEL = "gpt-5.4";

export class AiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiError";
  }
}

function stripFences(raw: string): string {
  return raw
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();
}

export async function jsonCompletion<T>(
  system: string,
  user: string,
): Promise<T> {
  let raw = "";
  try {
    const completion = await openai.chat.completions.create({
      model: MODEL,
      max_completion_tokens: 8192,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    });
    raw = completion.choices[0]?.message?.content?.trim() ?? "";
  } catch (err) {
    throw new AiError(
      `AI request failed: ${err instanceof Error ? err.message : String(err)}`,
    );
  }

  if (!raw) {
    throw new AiError("AI returned an empty response");
  }

  try {
    return JSON.parse(stripFences(raw)) as T;
  } catch {
    throw new AiError("AI returned an unparseable response");
  }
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
