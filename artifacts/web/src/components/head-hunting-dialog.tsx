import React, { useState } from "react";
import { Link } from "wouter";
import {
  useSearchHeadHunting,
  useImportHeadHunting,
  getListJobApplicationsQueryKey,
  type SourcedCandidate,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Sparkles, MapPin, Building2, Linkedin } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

function getApiError(err: unknown): { status?: number; message?: string } {
  if (err && typeof err === "object") {
    const e = err as { status?: number; data?: { error?: string } };
    return { status: e.status, message: e.data?.error };
  }
  return {};
}

type SourcedItem = SourcedCandidate;

export function HeadHuntingDialog({
  jobId,
  open,
  onOpenChange,
}: {
  jobId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [keywords, setKeywords] = useState("");
  const [location, setLocation] = useState("");
  const [results, setResults] = useState<SourcedItem[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [notConfigured, setNotConfigured] = useState<string | null>(null);

  const search = useSearchHeadHunting();
  const importMutation = useImportHeadHunting();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setNotConfigured(null);
    search.mutate(
      {
        jobId,
        data: {
          keywords: keywords.trim() || undefined,
          location: location.trim() || undefined,
        },
      },
      {
        onSuccess: (res) => {
          setResults(res.results);
          setSelected(new Set(res.results.map((r) => r.externalId)));
          if (res.results.length === 0) {
            toast({ title: "No candidates found for this search." });
          }
        },
        onError: (err) => {
          const { status, message } = getApiError(err);
          if (status === 503) {
            setNotConfigured(
              message ?? "Candidate sourcing is not configured.",
            );
            setResults([]);
          } else {
            toast({
              title: "Sourcing failed.",
              description: message,
              variant: "destructive",
            });
          }
        },
      },
    );
  };

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleImport = () => {
    const chosen = results.filter((r) => selected.has(r.externalId));
    if (chosen.length === 0) return;
    importMutation.mutate(
      { jobId, data: { candidates: chosen } },
      {
        onSuccess: (res) => {
          queryClient.invalidateQueries({
            queryKey: getListJobApplicationsQueryKey(jobId),
          });
          toast({
            title: `${res.imported} candidate${res.imported === 1 ? "" : "s"} imported into the pipeline.`,
          });
          onOpenChange(false);
          setResults([]);
          setSelected(new Set());
        },
        onError: () =>
          toast({ title: "Import failed.", variant: "destructive" }),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            Head Hunting AI
          </DialogTitle>
          <DialogDescription>
            Source external candidates for this role and rank them with AI.
            Defaults are derived from the job; override below if needed.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSearch} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="hh-keywords">Keywords</Label>
              <Input
                id="hh-keywords"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder="Defaults to job title"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="hh-location">Location</Label>
              <Input
                id="hh-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Defaults to job location"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={search.isPending}
            className="bg-primary text-primary-foreground px-5 py-2 rounded-md text-sm font-medium hover:opacity-90 disabled:opacity-50"
          >
            {search.isPending ? "Sourcing..." : "Source candidates"}
          </button>
        </form>

        {notConfigured && (
          <div className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
            {notConfigured}
          </div>
        )}

        {results.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">
                {results.length} sourced — {selected.size} selected
              </span>
            </div>
            <div className="space-y-2">
              {results.map((r) => (
                <label
                  key={r.externalId}
                  className="flex gap-3 rounded-lg border p-3 cursor-pointer hover:bg-muted/50"
                >
                  <Checkbox
                    checked={selected.has(r.externalId)}
                    onCheckedChange={() => toggle(r.externalId)}
                    className="mt-1"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium truncate">
                        {r.firstName} {r.lastName}
                      </span>
                      <Badge variant="secondary" className="flex-shrink-0">
                        {r.matchScore}% match
                      </Badge>
                    </div>
                    {r.title && (
                      <div className="text-sm text-muted-foreground">
                        {r.title}
                      </div>
                    )}
                    <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground">
                      {r.company && (
                        <span className="flex items-center gap-1">
                          <Building2 className="w-3 h-3" />
                          {r.company}
                        </span>
                      )}
                      {r.location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {r.location}
                        </span>
                      )}
                      {r.linkedinUrl && (
                        <a
                          href={r.linkedinUrl}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-1 underline"
                        >
                          <Linkedin className="w-3 h-3" />
                          LinkedIn
                        </a>
                      )}
                    </div>
                    {r.matchSummary && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        {r.matchSummary}
                      </p>
                    )}
                  </div>
                </label>
              ))}
            </div>
          </div>
        )}

        <DialogFooter>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-4 py-2 border rounded-md text-sm font-medium hover:bg-muted"
          >
            Close
          </button>
          {results.length > 0 && (
            <button
              type="button"
              onClick={handleImport}
              disabled={importMutation.isPending || selected.size === 0}
              className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
            >
              {importMutation.isPending
                ? "Importing..."
                : `Import ${selected.size} to pipeline`}
            </button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function HeadHuntingUpsell({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            Head Hunting AI is a PRO feature
          </DialogTitle>
          <DialogDescription>
            Upgrade your workspace to PRO to source external candidates for any
            job, rank them with AI, and import them straight into your pipeline.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-4 py-2 border rounded-md text-sm font-medium hover:bg-muted"
          >
            Maybe later
          </button>
          <Link
            href="/settings"
            onClick={() => onOpenChange(false)}
            className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium"
          >
            View plans
          </Link>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
