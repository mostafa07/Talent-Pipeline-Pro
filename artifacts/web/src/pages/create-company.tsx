import React, { useState } from "react";
import { useCreateCompany } from "@workspace/api-client-react";
import { useAppContext } from "@/lib/context";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

export default function CreateCompany() {
  const [name, setName] = useState("");
  const createCompany = useCreateCompany();
  const { setCompanyId } = useAppContext();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createCompany.mutate({ data: { name } }, {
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
        <h1 className="text-2xl font-bold mb-6 text-center">Create your workspace</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Company Name</label>
            <input 
              type="text" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full p-2 border rounded-md"
              required
            />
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
