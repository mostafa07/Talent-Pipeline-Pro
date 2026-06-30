/**
 * Shared upload validation rules for resume/document uploads.
 *
 * These constants and helpers are mirrored on the client
 * (`artifacts/web/src/lib/uploadValidation.ts`). Keep both in sync so the
 * client gives early feedback and the server enforces the same rules and
 * cannot be bypassed.
 */

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const MAX_UPLOAD_LABEL = "10 MB";

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "text/markdown",
]);

const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".txt", ".md", ".markdown"];

export const ALLOWED_TYPES_LABEL = "PDF, DOCX, or plain text (TXT/Markdown)";

function hasAllowedExtension(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

/**
 * Returns true when the file looks like a supported resume/document, based on
 * its MIME type or, when the browser sends a generic/empty type, its extension.
 */
export function isAllowedUploadType(
  fileName: string,
  contentType: string,
): boolean {
  const type = (contentType || "").toLowerCase().trim();
  if (ALLOWED_MIME_TYPES.has(type)) {
    return true;
  }
  // Browsers sometimes omit or use a generic type (e.g. application/octet-stream);
  // fall back to the file extension in that case.
  return hasAllowedExtension(fileName);
}
