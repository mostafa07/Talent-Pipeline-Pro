---
name: Inline PDF viewer on mobile
description: How the Expo app renders resumes/documents inline across web and native
---

Mobile renders resume/document PDFs inline via a platform-split component pair, not a single lib.

**Rule:** Use `components/PdfView.web.tsx` (real `<iframe>` via `React.createElement`) for web and `components/PdfView.tsx` (`react-native-webview` `WebView`) for native. Metro resolves the `.web.tsx` extension automatically, so the native `react-native-webview` module is never imported into the web bundle.

**Why:** `react-native-webview` has no usable web build; importing it on web breaks the Expo web bundle. The web preview (Expo dev domain) is the primary verification path, so it must stay clean. `react-native-webview` is Expo Go compatible — pin to the version in expo's `bundledNativeModules.json` (was 13.15.0 for SDK 54), not `latest`.

**How to apply:** For any new inline document/web-content rendering in the Expo app, add or reuse a platform-split `*.tsx` / `*.web.tsx` pair rather than importing `react-native-webview` directly in a shared file.

**Storage URLs need no auth:** `/api/storage/objects/*` is not gated (authMiddleware only populates `req.user`; ACL checks are commented out), so an iframe/WebView can load the file URL directly without the mobile bearer token. Resolve `/objects/...` paths to `${getApiBaseUrl()}/api/storage${fileUrl}`.
