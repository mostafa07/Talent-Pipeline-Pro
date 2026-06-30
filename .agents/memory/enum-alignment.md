---
name: Enum alignment UI to DB
description: Why frontend select options must exactly match Postgres enum members in TalentFlow.
---

The OpenAPI/Orval-generated Zod request bodies type enum-like fields (interview
`type`, application `source`, job `status`/`employmentType`, feedback
`recommendation`) as loose `zod.string()`, not strict enums. Routes then cast
the value and insert directly into Drizzle pgEnum columns.

**Consequence:** an out-of-range value passes Zod validation, reaches the DB,
and fails with a Postgres enum error surfaced as a 500 — not a clean 400.

**Why:** the contract is intentionally loose; the DB schema (`lib/db/src/schema/ats.ts`)
is the real source of truth for allowed values.

**How to apply:** when adding any `<Select>` whose value feeds an enum column,
copy the option values verbatim from the matching `pgEnum` in `ats.ts`.
Current enums: interviewType `phone|video|onsite|technical`; applicationSource
`linkedin|portal|referral|agency|other`; jobStatus `open|closed|draft`;
employmentType `full_time|part_time|contract|internship`; recommendation
`hire|no_hire|maybe`.
