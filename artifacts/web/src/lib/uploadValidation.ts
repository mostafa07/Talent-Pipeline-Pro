/**
 * Shared upload validation rules for resume/document uploads.
 *
 * Mirrored on the server (`artifacts/api-server/src/lib/uploadValidation.ts`).
 * Keep both in sync: the client gives early feedback, the server enforces the
 * same rules so they cannot be bypassed.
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

function isAllowedUploadType(fileName: string, contentType: string): boolean {
  const type = (contentType || "").toLowerCase().trim();
  if (ALLOWED_MIME_TYPES.has(type)) {
    return true;
  }
  return hasAllowedExtension(fileName);
}

/**
 * Validates a file against the size and type rules. Returns an error message
 * when the file is not acceptable, or null when it is valid.
 */
export function validateUploadFile(file: File): string | null {
  if (file.size > MAX_UPLOAD_BYTES) {
    return `File is too large. The maximum upload size is ${MAX_UPLOAD_LABEL}.`;
  }
  if (!isAllowedUploadType(file.name, file.type)) {
    return `Unsupported file type. Please upload a ${ALLOWED_TYPES_LABEL} file.`;
  }
  return null;
}
