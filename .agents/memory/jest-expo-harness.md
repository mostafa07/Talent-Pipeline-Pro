---
name: jest-expo component test harness (pnpm monorepo)
description: How to add committed component tests for the Expo mobile artifact without breaking on native modules.
---

# jest-expo component tests for the mobile artifact

Committed component tests (react-test-renderer via @testing-library/react-native)
are the durable alternative to the ephemeral runTest UI agent — code review wants a
diff, not just a passing agent run.

Setup that works for Expo SDK 54 / RN 0.81 / React 19 in this pnpm monorepo:
- Dev deps (mobile artifact, all devDependencies): `jest-expo@~54`, `jest@^29`,
  `@testing-library/react-native@^13`, `react-test-renderer` pinned to the exact
  React version, `@types/react-test-renderer`.
- `jest.config.js`: `preset: "jest-expo"`, `moduleNameMapper { "^@/(.*)$": "<rootDir>/$1" }`,
  `setupFilesAfterEnv`, and a `testMatch`. **Do NOT override `transformIgnorePatterns`** —
  a custom value drops the preset defaults and RN's `jest/setup.js` then fails with
  "Cannot use import statement outside a module" on `@react-native/js-polyfills`.
- `react-native-safe-area-context/jest/mock` does NOT export `useSafeAreaInsets`
  (renders as "not a function"). Mock the module inline in `jest.setup.js` returning
  `useSafeAreaInsets: () => ({top,right,bottom,left:0})` and stub SafeAreaProvider.
- Mock heavy/native `@/` imports per test: e.g. `@/lib/auth` (pulls expo-auth-session)
  and platform-split `@/components/PdfView` (native webview). `@expo/vector-icons`
  renders fine but emits benign `act(...)` warnings from async font load — not failures.
- Exclude `**/*.test.ts(x)`, `jest.config.js`, `jest.setup.js` in the mobile
  `tsconfig.json` so jest globals don't pollute `tsc --noEmit`.

**Why:** keeps typecheck clean and avoids the RN transform / native-module dead-ends
that make ad-hoc jest configs fail on the first run.
