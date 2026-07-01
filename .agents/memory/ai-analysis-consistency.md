---
name: AI analysis consistency (fingerprint + deterministic)
description: How AI candidate analysis is made reproducible — input fingerprint reuse + pinned generation settings — and the OpenAI param-fallback pattern.
---

# AI candidate analysis consistency

Re-running AI candidate analysis on unchanged inputs must return the SAME stored
result. Two mechanisms together:

1. **Input fingerprint reuse.** The analyze route hashes (sha256) the exact
   inputs that feed the prompt (candidate identity/title/company/location +
   latest resume, job title/dept/location/description/requirements) into
   `applications.ai_input_fingerprint`. On analyze: if a prior result exists AND
   the fingerprint matches AND `force` is not set → return the stored analysis
   with NO model call. Otherwise recompute and store the new fingerprint.
   **Why:** the model is nondeterministic across calls even with a seed; the
   only way to guarantee identical stored output is to not call it again.
   **How to apply:** if you add/remove any field that influences the prompt, add
   it to the fingerprint string too, or stale reuse will serve outdated scores.

2. **Deterministic generation settings.** `jsonCompletion(..., {deterministic:true})`
   pins a fixed seed (DEFAULT_SEED=42) + temperature 0. Only candidate analysis
   opts in; other AI features left as-is (out of scope).

## OpenAI param fallback (important)

Some models reject `seed` and/or `temperature` with a 400/422. `jsonCompletion`
progressively degrades: try `{seed, temperature:0}` → `{seed}` → base params,
falling back ONLY on `isUnsupportedParamError` (400/422 param errors), never on
real failures. **Why:** a picky reasoning model would otherwise 500 the whole
analyze endpoint. Determinism is best-effort; the fingerprint is the hard
guarantee.

Typing: OpenAI's create() is overloaded, so derive
`type ChatCompletionCreateParams = Parameters<typeof openai.chat.completions.create>[0]`
and narrow the result with `"choices" in completion` (the return union includes
Stream).

## Testing gotcha

Integration tests share one live DB across the describe. Stored analysis +
fingerprint leak between cases. Create a FRESH candidate + application in
`beforeEach` so reuse/recompute assertions are isolated. Remember
`toHaveBeenCalledTimes(n)` is a cumulative total, not calls-since-last-check: a
reuse asserts the count is UNCHANGED, not 0.
