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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { PageHeader } from "@/components/page-header";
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
      <PageHeader
        className="mb-0"
        title="Resume"
        description="Upload new versions of your resume. Hiring teams see the latest version."
      />

      <Card>
        <CardHeader>
          <CardTitle>Upload a new version</CardTitle>
          <CardDescription>
            Paste your resume text so hiring teams and AI analysis can review it.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="resume-file-name">File name</Label>
              <Input
                id="resume-file-name"
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder="jane-doe-resume.pdf"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="resume-content">Resume content</Label>
              <Textarea
                id="resume-content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="min-h-[160px]"
                placeholder="Paste your resume text here..."
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <div className="flex justify-end">
              <Button type="submit" isLoading={upload.isPending}>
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
                <Skeleton key={i} className="h-16 rounded-lg" />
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
