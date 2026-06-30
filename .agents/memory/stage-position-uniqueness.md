---
name: Stage position uniqueness
description: How (job_id, position) uniqueness is enforced for pipeline stages and how to detect the violation
---
- A Postgres unique index `stages_job_id_position_unique` on `stages (job_id, position)` is the final guard against two stages on the same job sharing a position. The CreateStage advisory lock only protects auto-computed positions; explicit positions and UpdateStage moves rely on this index.
- CreateStage/UpdateStage in `artifacts/api-server/src/routes/jobs.ts` catch the violation and return 409.

**Why:** Application-level serialization alone cannot cover manual edits, the update endpoint, or future code paths.

**How to apply:** Detecting the violation requires walking the error `cause` chain — Drizzle wraps the driver error in `DrizzleQueryError`, so the pg error carrying SQLSTATE `23505` sits on `.cause`, not on the top-level error. A flat `err.code` check returns 500 instead of 409.
