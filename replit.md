# TalentFlow

A multi-tenant applicant tracking system (ATS) SaaS. Recruiting teams manage job posts, candidates, and a Kanban hiring pipeline across separate company workspaces, with AI candidate analysis, notes, interviews, role-based feedback, and status-change emails.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at `/api`)
- `pnpm --filter @workspace/web run dev` — run the web frontend (proxied at `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/scripts run seed` — seed demo data (dev only; requires an existing logged-in user)
- `pnpm --filter @workspace/api-server run test` — run integration tests (vitest + supertest)
- Required env: `DATABASE_URL`, `SESSION_SECRET`, Replit Auth vars, `AI_INTEGRATIONS_OPENAI_BASE_URL` / `AI_INTEGRATIONS_OPENAI_API_KEY`

Run/restart apps via Replit workflows (`artifacts/api-server: API Server`, `artifacts/web: web`), not root `pnpm dev`.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5; Auth: Replit Auth (OpenID Connect)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec) → React Query hooks + Zod schemas
- Frontend: React + Vite, wouter, dnd-kit (Kanban), shadcn/ui
- AI: OpenAI integration (candidate analysis vs job requirements)

## Where things live

- API contract (source of truth): `lib/api-spec/openapi.yaml` → generates `@workspace/api-client-react` hooks and `@workspace/api-zod` schemas
- DB schema: `lib/db/src/schema/ats.ts` (companies, members, jobs, stages, candidates, resumes, applications, notes, interviews, feedback, emails, activity) + `auth.ts`
- Backend routes: `artifacts/api-server/src/routes/{companies,jobs,candidates,applications,dashboard,auth,health}.ts`; shared helpers in `artifacts/api-server/src/lib/ats.ts`
- Frontend: `artifacts/web/src/` (pages, components, `lib/context.tsx` for active-company state)
- Replit Auth web client: `lib/replit-auth-web`

## Architecture decisions

- Multi-tenant: every ATS route enforces membership via `requireMember(companyId)`. Cross-entity writes (e.g. creating an application) validate that candidate and stage belong to the same company/job to prevent cross-tenant linkage.
- Active company is client-side state (`AppProvider` + localStorage `talentflow_companyId`); company is resolved server-side from the entity, never trusted from the client for authorization.
- Dates are serialized to ISO strings and `stages.isFinal` stored as integer 0/1 but returned as boolean — to match generated Zod schemas.
- Auth uses `useAuth()` from `@workspace/replit-auth-web`; do NOT use the generated client for auth endpoints. Generic "Log in"/"Log out" labels.

## Product

- Company workspaces with roles: admin, recruiter, interviewer
- Job posts with custom pipeline stages and quick status changes; searchable/filterable lists (jobs by status + department, team by role)
- Kanban candidate board (drag-and-drop) with optional swimlanes (group by source/status)
- Candidates with versioned resume/document history and editable profiles; multi-source applications
- AI candidate analysis scoring a candidate against job requirements
- Notes, interviews, and role-based feedback per application
- Manual emails plus auto status-change emails on stage moves

## Gotchas

- Do NOT run `pnpm dev` at the workspace root; use workflows. Verify with `typecheck`, not `build`.
- After editing routes, restart the `artifacts/api-server: API Server` workflow — dev mode builds on start, so stale builds serve old code.
- Email delivery is real via the Gmail integration: `artifacts/api-server/src/lib/email.ts` (`sendCandidateEmail`) fetches the Gmail OAuth token from the Replit connectors proxy and calls the Gmail REST API. Both manual and auto status-change emails attempt real delivery; the `emails` row records `status` (`sent`/`failed`) and an `error` reason on failure. If the Gmail integration is not connected, sends are recorded as `failed` with a clear reason instead of silently succeeding. Emails are sent from the connected Gmail account.
- After changing `lib/*`, run `pnpm run typecheck:libs` before leaf artifact checks.

## User preferences

- No emojis in the UI.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
