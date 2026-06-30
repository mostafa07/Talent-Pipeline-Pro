import type { File } from "@google-cloud/storage";

const MAX_TEXT_LENGTH = 100_000;

function normalize(text: string): string {
  const trimmed = text.replace(/\u0000/g, "").replace(/[ \t]+\n/g, "\n").trim();
  return trimmed.length > MAX_TEXT_LENGTH
    ? trimmed.slice(0, MAX_TEXT_LENGTH)
    : trimmed;
}

function isPdf(contentType: string, fileName: string): boolean {
  return (
    contentType.includes("pdf") || fileName.toLowerCase().endsWith(".pdf")
  );
}

function isDocx(contentType: string, fileName: string): boolean {
  return (
    contentType.includes(
      "vnd.openxmlformats-officedocument.wordprocessingml.document",
    ) || fileName.toLowerCase().endsWith(".docx")
  );
}

function isPlainText(contentType: string, fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return (
    contentType.startsWith("text/") ||
    lower.endsWith(".txt") ||
    lower.endsWith(".md") ||
    lower.endsWith(".markdown")
  );
}

/**
 * Extracts plain text from a resume/document file stored in object storage.
 * Supports PDF, DOCX and plain-text files. Returns null when the format is
 * unsupported or extraction yields no usable text.
 */
export async function extractResumeText(
  file: File,
  fileName: string,
  contentType: string,
): Promise<string | null> {
  const [buffer] = await file.download();

  if (isPdf(contentType, fileName)) {
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    try {
      const result = await parser.getText();
      const text = normalize(result.text ?? "");
      return text.length > 0 ? text : null;
    } finally {
      await parser.destroy();
    }
  }

  if (isDocx(contentType, fileName)) {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer });
    const text = normalize(result.value ?? "");
    return text.length > 0 ? text : null;
  }

  if (isPlainText(contentType, fileName)) {
    const text = normalize(buffer.toString("utf-8"));
    return text.length > 0 ? text : null;
  }

  return null;
}
