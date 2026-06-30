---
name: api-server integration tests
description: How TalentFlow api-server e2e tests are structured and how to keep integration-dependent routes deterministic.
---

# api-server integration tests

Tests live in `artifacts/api-server/test/*.test.ts`, run via Vitest + Supertest against the **live dev DB** by importing `app from "../src/app"`. Config: `fileParallelism: false`, globals on, 30s timeouts. Auth uses helper `createTestUser()` → `user.authHeader` Bearer header; cleanup via `deleteCompany` (cascades company-scoped rows) + `deleteTestUser`.

## Keep integration-dependent routes deterministic by mocking the lib module

Routes that call out to real integrations (Gmail email, OpenAI, candidate sourcing) must NOT be exercised against live connectors in tests — they would either send real email, make real model calls, or be flaky on connector state.

**Rule:** mock the lib module with `vi.hoisted` + `vi.mock` so you can drive both success and failure branches.

- Email: `vi.mock("../src/lib/email", () => ({ sendCandidateEmail: sendMock }))`; drive `{ok:true}` (route records `status:"sent"`) vs `{ok:false,error}` (records `status:"failed"`). Both branches return 201.
- Head-hunting AI: mock `@workspace/integrations-openai-ai-server` (`openai.chat.completions.create`) and `../src/lib/sourcing` (`getSourcingProvider` returning a configured stub + a `SourcingNotConfiguredError` class). Lets you assert ranking/sorting and the 502 AI-degradation path without real calls.

**Why:** the Replit container has `REPLIT_CONNECTORS_HOSTNAME` set even in tests, so unmocked email could attempt real Gmail delivery if the connector happened to be bound; AI calls are slow/non-deterministic. Mocking the module (resolved to the same absolute path the route imports) is per-file isolated under Vitest.

**How to apply:** the unmocked graceful-degradation paths are still worth testing without mocks — e.g. head-hunting search with the real (unconfigured) sourcing provider returns 503, and the PRO gate (`requireProMember`) returns 403 `{code:"upgrade_required"}` on the free plan. Flip plan with `db.update(companiesTable).set({plan:"pro"})`. Stripe is never ready in tests (`isStripeReady()` false) so billing checkout/portal return 503 for admins (after the non-admin 403 from `requireAdminMember`).

## Candidate portal cookie handling

Portal auth uses cookie `candidate_sid` (set with `secure:true`). Supertest agents won't replay a secure cookie over http — capture it from `res.headers["set-cookie"]` (find the `candidate_sid=` entry, take the `name=value` before `;`) and pass it via `.set("Cookie", cookie)`. Clean up `candidateAccountsTable` rows by email in `afterAll` (not company-scoped, email globally unique).
