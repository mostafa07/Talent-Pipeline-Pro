# TalentFlow — Feature Backlog

Prioritized list of future features and improvements. Grouped by priority.
No item here is started; this is a planning document.

## P0 — Core gaps (high value, expected of an ATS)

- **Real email delivery.** Email sending is currently mocked (rows inserted into
  `emails` with status `sent`, nothing delivered). Integrate a provider
  (e.g. SendGrid) so manual emails and auto status-change emails actually send.
  Requires the user's provider account/credentials.
- **Resume upload + parsing.** Candidates have a `resumes` table but no upload
  flow. Add file upload (object storage), store the file, and extract text so AI
  analysis can score against real resume content instead of profile fields.
- **Candidate edit + delete.** Candidate profiles can be created but not edited
  or removed from the UI. Add an edit dialog and archive/delete with guards.
- **Application status transitions.** Surface hire/reject/withdraw actions on the
  application detail page (the backend supports status) with confirmation, and
  trigger the corresponding status-change email.
- **Stage management UI.** Jobs auto-create default stages, but there is no UI to
  rename, reorder, recolor, add, or remove pipeline stages per job.

## P1 — Collaboration & workflow

- **Team member management UI.** Backend supports inviting members and roles
  (admin/recruiter/interviewer); add a settings page to view, invite, change
  roles, and remove members.
- **Role-based UI permissions.** Enforce role differences in the frontend
  (e.g. interviewers see assigned candidates and submit feedback only; recruiters
  manage pipeline; admins manage company/members).
- **Interview lifecycle.** Mark interviews completed/cancelled, link feedback to a
  specific interview, and add interviewer assignment + calendar export (.ics).
- **@mentions and notifications.** Mention teammates in notes and notify them;
  in-app notification center for pipeline events.
- **Email templates.** Reusable templates with variables (candidate name, job
  title, stage) for common stages (rejection, offer, interview invite).

## P2 — Intelligence & reporting

- **Pipeline analytics dashboard.** Time-in-stage, conversion rates between
  stages, source effectiveness, time-to-hire, and offer acceptance rate.
- **AI improvements.** Resume-aware scoring, suggested interview questions per
  candidate, summary of all feedback, and duplicate-candidate detection.
- **Bulk actions.** Multi-select candidates to move stage, reject, or email.
- **Saved views & advanced filters.** Filter candidates/applications by stage,
  source, rating, tags; save filter presets.
- **Candidate tags & talent pools.** Tag candidates and group them into reusable
  pools for future roles.

## P3 — Platform & polish

- **Public careers page / application portal.** External job listing pages and a
  candidate-facing application form that feeds the `portal` source.
- **Audit log.** Extend the activity feed into a full audit trail of who changed
  what and when.
- **Search.** Global search across candidates, jobs, and applications.
- **Data export.** CSV/JSON export of candidates and pipeline data.
- **Onboarding flow.** First-run setup wizard to create a company, first job, and
  invite teammates.
- **Accessibility & responsive passes.** Audit keyboard navigation, color
  contrast, and mobile layouts of the Kanban board.

## Testing & infrastructure follow-ups

- **Isolated test database.** Integration tests currently run against the dev DB
  with unique data + cleanup. Move to a dedicated/ephemeral test database to fully
  isolate test runs from dev data.
- **Frontend component/E2E tests.** Add UI tests (e.g. Playwright) for the
  critical flows: create job, add candidate, drag-and-drop pipeline, schedule
  interview, submit feedback.
- **CI pipeline.** Run typecheck + tests automatically on every change.
