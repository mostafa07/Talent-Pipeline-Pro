---
name: expo-router typed-route regeneration
description: Why typecheck fails on a newly-added route href until the expo dev server runs
---

After adding a new route file under `app/` (e.g. `app/create-company.tsx`), a static
`router.push("/create-company")` fails typecheck with TS2345 — the path is "not assignable"
to the href union — even though the route exists.

**Why:** expo-router's typed routes live in `.expo/types/router.d.ts`, which is regenerated
only when the Metro/Expo dev server runs. `tsc --noEmit` reads the stale file and the new
route is absent from the generated href union.

**How to apply:** restart the mobile workflow (named `artifacts/mobile: expo`) and wait
~10s for typegen; confirm with `rg -c "<route>" artifacts/mobile/.expo/types/router.d.ts`,
then re-run `pnpm --filter @workspace/mobile run typecheck`. Do NOT cast the href to work
around it. Unrelated: if api-client-react hooks (e.g. useUpdateMember) report "no exported
member", the lib declarations are stale — run `pnpm run typecheck:libs` first.
