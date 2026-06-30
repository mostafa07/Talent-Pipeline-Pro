import React, { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useCreateCompany } from "@workspace/api-client-react";
import { useAppContext } from "@/lib/context";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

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
    <div className="flex h-screen items-center justify-center bg-background">
      <div className="w-full max-w-md p-8 border rounded-lg shadow-sm bg-card">
        {hasCompanies && (
          <button
            type="button"
            onClick={() => setLocation("/")}
            className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to workspace
          </button>
        )}
        <h1 className="text-2xl font-bold mb-6 text-center">Create your workspace</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Company Name</label>
            <input 
              type="text" 
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              maxLength={NAME_MAX_LENGTH}
              aria-invalid={!!error}
              className={`w-full p-2 border rounded-md ${error ? "border-destructive" : ""}`}
            />
            {error && (
              <p className="text-sm text-destructive mt-1">{error}</p>
            )}
          </div>
          <button 
            type="submit" 
            disabled={createCompany.isPending}
            className="w-full bg-primary text-primary-foreground py-2 rounded-md font-medium"
          >
            {createCompany.isPending ? "Creating..." : "Create Workspace"}
          </button>
        </form>
      </div>
    </div>
  );
}
