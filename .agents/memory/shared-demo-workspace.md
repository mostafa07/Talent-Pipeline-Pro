---
name: Shared demo workspace
description: How the shared, editable demo company is authorized and protected, and what must stay consistent.
---

# Shared demo workspace

The demo company is a single shared workspace open to every logged-in user, identified by a durable `companies.is_demo` integer flag (0/1), never by name.

**Rules that must stay consistent:**
- `requireMember` is the single authorization chokepoint: for a demo company it returns role `admin` for any logged-in user (even with no `members` row, and overriding a lower stored role). `requireProMember`/`requireAdminMember` build on it, so this transparently unlocks PRO + admin everywhere. Do NOT weaken this for non-demo companies.
- The demo is permanently PRO. `refreshCompanyBilling` short-circuits to `pro` for demo companies and never persists a downgrade. Billing checkout/portal routes reject demo companies.
- `GET /companies` injects demo companies for everyone with role `admin`, in addition to their real memberships. The API response shape does not expose `is_demo`, so tests can't distinguish demo rows by field — assert subset/role instead of exclusivity.

**Why:** The demo must stay available to everyone forever so a single user can't remove or downgrade it for the rest; data *inside* it stays fully editable.

**How to apply:** Any new protected route already goes through `requireMember`, so it works automatically. When adding company-level mutations (delete, plan change, ownership), guard them against `isDemoCompany(companyId)`.

The seed (`scripts/src/seed.ts`) is de-personalized: it creates the flagged PRO demo with synthetic `demo-teammate-*` users (persisted, upserted, never deleted) for the roster and authorship, and is idempotent (wipes prior demo by flag or legacy name, then rebuilds). It does not require or attach to a real logged-in user.

**Seed enrichment invariants (must stay consistent):**
- Custom job pipelines (`customStages`) MUST keep stage names `Hired`, `Rejected`, and `Offer` — the application status + status-change-email logic keys off those exact names, not `isFinal`/position. A custom pipeline that renames them silently breaks hired/rejected status and the offer/final emails.
- Archived candidates (`archived: true` in the seed) are excluded from job pools via `activeCandidates`; only they carry `archivedAt`. Their emails stay set so the re-add-collision flow is exercisable.
- Within-stage `position` is assigned from a per-`stageId` counter so Kanban cards don't all stack at 0. `poolSize = stages.length + 2` guarantees every stage gets at least one card.
