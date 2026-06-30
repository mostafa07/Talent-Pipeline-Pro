---
name: Multi-tenant isolation in ATS routes
description: Cross-entity ownership checks required when writing applications/stages
---

Every ATS route enforces membership via `requireMember(companyId)`, but membership alone is NOT enough for writes that link entities.

**Rule:** When a write references multiple entities by global serial ID (e.g. creating an application from a jobId + candidateId + stageId), validate that every referenced entity belongs to the same company/job before inserting. IDs are global serials, so a member of Company A can otherwise reference Company B's candidate/stage.

**Why:** A code review caught that `POST /applications` checked membership only against the job's company, allowing a Company A user to attach a Company B candidate (then leak that candidate's PII via the application GET endpoints). Same gap existed for `stageId` on create and PATCH.

**How to apply:** In application create/update, confirm `candidate.companyId === job.companyId` and `stage.jobId === job.id`; reject mismatches with 400. Apply the same pattern to any future route that links cross-table entities by ID.
