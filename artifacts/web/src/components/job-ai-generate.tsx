import React, { useState } from "react";
import { useGenerateJobDraft, type JobDraft } from "@workspace/api-client-react";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Sparkles } from "lucide-react";

export function JobAiGenerate({
  companyId,
  onGenerated,
}: {
  companyId: number;
  onGenerated: (draft: JobDraft) => void;
}) {
  const [brief, setBrief] = useState("");
  const [error, setError] = useState<string | null>(null);
  const generate = useGenerateJobDraft();

  const handleGenerate = () => {
    const trimmed = brief.trim();
    if (!trimmed) return;
    setError(null);
    generate.mutate(
      { data: { companyId, brief: trimmed } },
      {
        onSuccess: (draft) => {
          onGenerated(draft);
        },
        onError: () => {
          setError("Generation failed. Please try again.");
        },
      },
    );
  };

  return (
    <div className="rounded-md border border-dashed bg-muted/30 p-3 space-y-2">
      <div className="flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-primary" />
        <Label htmlFor="ai-brief" className="text-sm font-medium">
          Generate with AI
        </Label>
      </div>
      <Textarea
        id="ai-brief"
        value={brief}
        onChange={(e) => setBrief(e.target.value)}
        placeholder="Describe the role in a sentence or two, e.g. 'Senior backend engineer for our payments team, Go and Postgres, remote'"
        rows={2}
        disabled={generate.isPending}
      />
      {error && <p className="text-sm text-destructive">{error}</p>}
      <button
        type="button"
        onClick={handleGenerate}
        disabled={generate.isPending || !brief.trim()}
        className="bg-primary text-primary-foreground px-3 py-1.5 rounded-md text-sm font-medium disabled:opacity-50 flex items-center gap-2"
      >
        <Sparkles className="w-3.5 h-3.5" />
        {generate.isPending ? "Generating..." : "Generate draft"}
      </button>
    </div>
  );
}
