import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListCandidateResumes,
  getListCandidateResumesQueryKey,
  useUploadCandidateResume,
} from "@workspace/api-client-react";
import type { Resume } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { PageTransition } from "@/lib/motion";
import { FileText, Eye } from "lucide-react";
import { ResumeViewer } from "@/components/resume-viewer";

export default function CandidateResume() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: resumes, isLoading } = useListCandidateResumes({
    query: { queryKey: getListCandidateResumesQueryKey() },
  });

  const upload = useUploadCandidateResume();
  const [fileName, setFileName] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerResume, setViewerResume] = useState<Resume | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!fileName.trim()) {
      setError("Please give your resume a file name.");
      return;
    }
    upload.mutate(
      { data: { fileName: fileName.trim(), content: content.trim() || undefined } },
      {
        onSuccess: () => {
          toast({ title: "Resume uploaded." });
          setFileName("");
          setContent("");
          queryClient.invalidateQueries({ queryKey: getListCandidateResumesQueryKey() });
        },
        onError: (err) => {
          const status = (err as { status?: number })?.status;
          setError(
            status === 400
              ? "Apply to a job first, then you can add resume versions."
              : "Failed to upload resume. Please try again.",
          );
        },
      },
    );
  };

  return (
    <PageTransition className="p-8 max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Resume</h1>
        <p className="text-muted-foreground mt-1">
          Upload new versions of your resume. Hiring teams see the latest version.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Upload a new version</CardTitle>
          <CardDescription>
            Paste your resume text so hiring teams and AI analysis can review it.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">File name</label>
              <input
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                className="w-full p-2 border rounded-md bg-background"
                placeholder="jane-doe-resume.pdf"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Resume content</label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full p-2 border rounded-md bg-background min-h-[160px]"
                placeholder="Paste your resume text here..."
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <div className="flex justify-end">
              <Button type="submit" disabled={upload.isPending}>
                {upload.isPending ? "Uploading..." : "Upload resume"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Version history</CardTitle>
          <CardDescription>Every resume version you've uploaded.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[0, 1].map((i) => (
                <div key={i} className="h-16 bg-muted rounded-lg animate-pulse" />
              ))}
            </div>
          ) : !resumes || resumes.length === 0 ? (
            <p className="text-sm text-muted-foreground">No resume versions yet.</p>
          ) : (
            <div className="space-y-3">
              {resumes.map((resume) => (
                <div key={resume.id} className="flex items-center gap-3 rounded-lg border p-4">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium truncate">{resume.fileName}</div>
                    <div className="text-xs text-muted-foreground">
                      Version {resume.version} · {new Date(resume.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="shrink-0"
                    onClick={() => {
                      setViewerResume(resume);
                      setViewerOpen(true);
                    }}
                  >
                    <Eye className="w-4 h-4 mr-1.5" />
                    View
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      <ResumeViewer
        resume={viewerResume}
        open={viewerOpen}
        onOpenChange={setViewerOpen}
      />
    </PageTransition>
  );
}
