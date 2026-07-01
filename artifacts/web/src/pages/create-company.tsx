import React, { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useCreateCompany } from "@workspace/api-client-react";
import { useAppContext } from "@/lib/context";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { PageTransition } from "@/lib/motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const NAME_MAX_LENGTH = 100;

export default function CreateCompany() {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const createCompany = useCreateCompany();
  const { setCompanyId, hasCompanies } = useAppContext();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const validate = (value: string): string | null => {
    const trimmed = value.trim();
    if (!trimmed) return "Company name is required.";
    if (trimmed.length > NAME_MAX_LENGTH)
      return `Company name must be ${NAME_MAX_LENGTH} characters or fewer.`;
    return null;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    const validationError = validate(name);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    createCompany.mutate({ data: { name: trimmed } }, {
      onSuccess: (company) => {
        setCompanyId(company.id);
        toast({ title: "Company created successfully." });
        setLocation("/");
      },
      onError: () => {
        toast({ title: "Failed to create company.", variant: "destructive" });
      }
    });
  };

  return (
    <PageTransition className="flex h-screen items-center justify-center bg-background">
      <div className="w-full max-w-md p-8 border rounded-lg shadow-sm bg-card">
        {hasCompanies && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setLocation("/")}
            className="mb-4 -ml-2 text-muted-foreground"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to workspace
          </Button>
        )}
        <h1 className="text-2xl font-bold mb-6 text-center">Create your workspace</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="company-name">Company Name</Label>
            <Input
              id="company-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              maxLength={NAME_MAX_LENGTH}
              aria-invalid={!!error}
              className={error ? "border-destructive" : ""}
            />
            {error && (
              <p className="text-sm text-destructive mt-1">{error}</p>
            )}
          </div>
          <Button
            type="submit"
            className="w-full"
            isLoading={createCompany.isPending}
          >
            {createCompany.isPending ? "Creating..." : "Create Workspace"}
          </Button>
        </form>
      </div>
    </PageTransition>
  );
}
