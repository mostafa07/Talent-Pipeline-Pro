---
name: Candidate email uniqueness
description: How candidate-email uniqueness is enforced per company (DB-level constraint + app translation).
---

Candidate emails are unique per company, case-insensitive, ignoring nulls. Enforced at the DB by a partial unique index `candidates_company_email_lower_unique` on `(company_id, lower(email)) WHERE email IS NOT NULL` in `lib/db/src/schema/ats.ts`.

**Why:** the application-level check-then-insert/update is not atomic, so concurrent creates (or a future bulk resume-parsing import) could slip duplicates past it. The DB index is the final guard.

**How to apply:** keep the friendly 409 behavior consistent — create and update routes pre-check via `findCandidateByEmail` AND catch SQLSTATE 23505 (walk the Drizzle error `cause` chain, not top-level `err.code`) to translate the violation into the same 409 with `existingCandidateId`/`existingCandidateName`. Reuse the `isUniqueViolation` cause-chain pattern shared with stage-position handling in `jobs.ts`.
