---
name: Web typecheck baseline noise & API error handling
description: Pre-existing web typecheck errors to ignore, and how to read structured API errors on the web client.
---

# Web app (`@workspace/web`) typecheck baseline

`pnpm --filter @workspace/web run typecheck` is NOT clean on baseline. Two shadcn UI files
fail with radix/React 19 `CSSProperties` index-signature skew (`--radix-${string}` missing):
`src/components/ui/button-group.tsx` and `src/components/ui/calendar.tsx`.

**How to apply:** When verifying web changes, scope errors to the files you touched
(`pnpm ... typecheck 2>&1 | grep <yourfile>`). Treat errors confined to `button-group.tsx`
/ `calendar.tsx` as pre-existing noise, not regressions — confirm with `git status` that
those files are unmodified.

# Reading structured API errors on the web client

The generated `@workspace/api-client-react` throws `ApiError` (has `.status` and parsed
`.data`) on non-2xx, but the `ApiError` **class is not exported** from the package barrel
(only `setBaseUrl`, `setAuthTokenGetter`, generated hooks/types). So `err instanceof ApiError`
is unavailable in consumers.

**How to apply:** To branch on HTTP status / structured error bodies (e.g. the PRO upsell
`503`/`{error}` or `403 {code:"upgrade_required"}`), duck-type the error:
`const { status, data } = err as { status?: number; data?: { error?: string } }`.
