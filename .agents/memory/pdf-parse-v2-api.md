---
name: pdf-parse v2 API
description: pdf-parse v2 is a class-based ESM rewrite, not the v1 default function — affects any PDF text extraction.
---

# pdf-parse v2 API

`pdf-parse@2.x` is a full rewrite and is NOT backward compatible with v1.

- v1: `import pdfParse from "pdf-parse"; const { text } = await pdfParse(buffer);` — a default function export.
- v2: there is no default export. Use the class:
  ```ts
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  try {
    const result = await parser.getText(); // result.text is the concatenated doc text
  } finally {
    await parser.destroy();
  }
  ```
- It is ESM (`"type": "module"`) and depends on `pdfjs-dist`. Keep it (and `mammoth`) in esbuild `externals` so the server bundles cleanly.
- `getText()` appends per-page markers like `-- 1 of 1 --` to the concatenated text. Harmless for AI analysis; strip if you need clean text.

**Why:** Following the v1 signature gives `Property 'default' does not exist on type ...` at typecheck and a runtime crash.
**How to apply:** Any resume/PDF text extraction in this repo (`artifacts/api-server/src/lib/resumeText.ts`) must use the class API above.
