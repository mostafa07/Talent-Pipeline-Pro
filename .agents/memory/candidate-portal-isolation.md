---
name: Candidate portal auth isolation
description: How the candidate self-service portal stays isolated from recruiter auth in TalentFlow
---

The candidate portal is a second, fully separate auth realm living inside the same web app and API server as the recruiter ATS.

- **Two cookies, one sessions table.** Candidate sessions reuse `sessionsTable` but with a distinct cookie name (`candidate_sid`) and a different session payload shape (`{ candidateAccountId }`). `requireCandidate` only reads the candidate cookie; recruiter middleware only reads the recruiter cookie. A candidate cookie hitting a recruiter route returns 401 (verified).
- **Why not one auth system:** recruiters use Replit Auth (OIDC); candidates are external people with no Replit account, so they need plain email+password. Keeping them as separate realms means neither can ever escalate into the other's data.

**How to apply:** any new candidate route must go through `requireCandidate` and resolve the company/tenant from the entity, never from client input. Candidates are matched to per-company candidate *records* by case-insensitive email; the canonical profile lives on `candidate_accounts`. Never expose recruiter-only fields (notes, feedback, AI scores) on candidate endpoints.

**Frontend routing:** the portal is mounted under `/portal*`, intercepted at the top of the web app router *before* the recruiter auth gate, and wrapped in its own `CandidateAuthProvider`. Same-origin cookies mean the generated React Query hooks work without any custom fetch/credentials config.
