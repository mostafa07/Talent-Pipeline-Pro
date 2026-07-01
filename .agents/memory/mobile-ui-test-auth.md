---
name: Mobile Expo UI test auth & navigation
description: How to run automated UI tests against the Expo mobile artifact given web-build auth limits.
---

# Mobile Expo UI testing (runTest) auth & navigation

The Expo web preview cannot hand the testing agent a bearer token, and deep-link
URL loads land on the wrong artifact. Two constraints to design around:

- **No token for the agent.** `expo-secure-store` is a web no-op (`ExpoSecureStore.web.js` exports `{}`), so after OIDC login the token is NOT in `localStorage` (only `talentflow_companyId` + dev-banner keys appear). The app authenticates its own api-client requests, but the testing agent's raw `[API]` fetches have no way to obtain `Authorization: Bearer`. Do not build mobile tests that create data via agent `[API]` calls.
- **Deep links resolve to the wrong app.** Telling the agent to navigate to a hard URL like `/application/79` loads the WEB artifact (its 404 has a sidebar + "Back to dashboard"), not the Expo app. Navigate via in-app taps only.

**Working recipe:** seed deterministic rows directly in the dev DB via `psql "$DATABASE_URL"` for a FIXED OIDC `sub` (user id = `claims.sub`; insert `users`, `companies`, `members` admin, `jobs`, `stages`, `candidates`, `resumes`, `applications`). Then the test logs in with that exact fixed sub (email/first/last in OIDC claims), which skips onboarding because membership already exists, and navigates by tapping testIDs: dashboard `job-<jobId>` -> pipeline `app-<applicationId>` -> application detail.

**Why:** avoids the token/CORS dead-end entirely and makes the run repeatable.

**How to apply:** mobile app detail is `/application/:id` (singular) with a "Documents (N)" section; resume row testID `resume-view-<resumeId>`, download `resume-download-<resumeId>`; viewer `resume-viewer-download` / `resume-viewer-close`; login button `login-button`. Non-PDF resume with text `content` renders inline. Mobile API base = `https://$REPLIT_DEV_DOMAIN` (EXPO_PUBLIC_DOMAIN), app served on the expo dev domain.
