import { useState } from "react";
import type { Resume } from "@workspace/api-client-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Download,
  Briefcase,
  GraduationCap,
  FileText,
  FileWarning,
} from "lucide-react";
import { format } from "date-fns";

function resolveFileUrl(fileUrl: string): string {
  return fileUrl.startsWith("/objects/")
    ? `/api/storage${fileUrl}`
    : fileUrl;
}

function isPdf(fileName: string, fileUrl: string | null | undefined): boolean {
  const target = `${fileName} ${fileUrl ?? ""}`.toLowerCase();
  return target.includes(".pdf");
}

interface ResumeViewerProps {
  resume: Resume | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ResumeViewer({ resume, open, onOpenChange }: ResumeViewerProps) {
  const [pdfFailed, setPdfFailed] = useState(false);

  const fileUrl = resume?.fileUrl ? resolveFileUrl(resume.fileUrl) : null;
  const pdf = resume ? isPdf(resume.fileName, resume.fileUrl) : false;
  const showPdf = !!fileUrl && pdf && !pdfFailed;
  const content = resume?.content?.trim() ?? "";
  const showText = !showPdf && content.length > 0;
  const canDownload = !!fileUrl;

  const hasParsed =
    !!resume &&
    ((resume.parsedSkills && resume.parsedSkills.length > 0) ||
      (resume.parsedTitles && resume.parsedTitles.length > 0) ||
      (resume.parsedEducation && resume.parsedEducation.length > 0) ||
      resume.parsedYearsExperience != null);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setPdfFailed(false);
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-w-5xl w-[95vw] h-[90vh] flex flex-col gap-0 p-0 overflow-hidden">
        {resume && (
          <>
            <DialogHeader className="px-6 py-4 border-b space-y-1 text-left">
              <DialogTitle className="truncate pr-8" title={resume.fileName}>
                {resume.fileName}
              </DialogTitle>
              <p className="text-sm text-muted-foreground">
                Version {resume.version} • Uploaded{" "}
                {format(new Date(resume.createdAt), "MMM d, yyyy")}
              </p>
            </DialogHeader>

            <div className="flex flex-1 min-h-0">
              <div className="flex-1 min-w-0 bg-muted/30 border-r">
                {showPdf ? (
                  <iframe
                    src={fileUrl!}
                    title={resume.fileName}
                    className="w-full h-full border-0"
                    onError={() => setPdfFailed(true)}
                  />
                ) : showText ? (
                  <div className="h-full overflow-auto p-6">
                    <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-foreground">
                      {content}
                    </pre>
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center gap-3 p-8 text-center">
                    <FileWarning className="w-10 h-10 text-muted-foreground" />
                    <div className="space-y-1">
                      <p className="text-sm font-medium">
                        This document can&apos;t be previewed here.
                      </p>
                      <p className="text-sm text-muted-foreground max-w-sm">
                        {pdfFailed
                          ? "The file failed to load in the viewer."
                          : fileUrl
                            ? "No inline preview is available for this file type and no extracted text was found."
                            : "No file is attached and no extracted text is available."}
                        {canDownload
                          ? " You can download it to view it on your device."
                          : ""}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <aside className="w-72 flex-shrink-0 overflow-auto p-5 space-y-5">
                <div className="space-y-1.5">
                  <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Document
                  </div>
                  <div className="flex items-start gap-2 text-sm">
                    <FileText className="w-4 h-4 mt-0.5 text-muted-foreground flex-shrink-0" />
                    <div className="min-w-0">
                      <div className="font-medium break-words">
                        {resume.fileName}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        v{resume.version} •{" "}
                        {format(new Date(resume.createdAt), "MMM d, yyyy")}
                      </div>
                    </div>
                  </div>
                </div>

                {hasParsed ? (
                  <div className="space-y-4 border-t pt-4">
                    <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      Parsed details
                    </div>
                    {resume.parsedYearsExperience != null && (
                      <div className="flex items-center gap-1.5 text-sm">
                        <Briefcase className="w-4 h-4 text-muted-foreground" />
                        <span className="font-medium">
                          {resume.parsedYearsExperience} yrs experience
                        </span>
                      </div>
                    )}
                    {resume.parsedTitles && resume.parsedTitles.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-xs text-muted-foreground">
                          Titles
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {resume.parsedTitles.map((t, i) => (
                            <span
                              key={i}
                              className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {resume.parsedSkills && resume.parsedSkills.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-xs text-muted-foreground">
                          Skills
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {resume.parsedSkills.map((s, i) => (
                            <span
                              key={i}
                              className="text-xs px-2 py-0.5 rounded-full bg-muted text-foreground border"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {resume.parsedEducation &&
                      resume.parsedEducation.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="text-xs text-muted-foreground">
                            Education
                          </div>
                          <div className="space-y-1">
                            {resume.parsedEducation.map((e, i) => (
                              <div
                                key={i}
                                className="flex items-start gap-1.5 text-xs text-muted-foreground"
                              >
                                <GraduationCap className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                                <span>{e}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                  </div>
                ) : (
                  <div className="border-t pt-4 text-xs text-muted-foreground">
                    No parsed details yet. Use &quot;Parse with AI&quot; on the
                    candidate page to extract skills, titles, experience, and
                    education.
                  </div>
                )}
              </aside>
            </div>

            <div className="flex justify-end gap-2 px-6 py-4 border-t">
              {canDownload && (
                <a
                  href={fileUrl!}
                  download={resume.fileName}
                  className="inline-flex items-center gap-1.5 px-4 py-2 border rounded-md text-sm font-medium hover:bg-muted"
                >
                  <Download className="w-4 h-4" />
                  Download
                </a>
              )}
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium"
              >
                Close
              </button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
