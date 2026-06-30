import React, { useState, useEffect } from "react";
import { useGetCompany, useUpdateCompany, getGetCompanyQueryKey, getListCompaniesQueryKey } from "@workspace/api-client-react";
import { useAppContext } from "@/lib/context";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { PageTransition } from "@/lib/motion";
import { Skeleton } from "@/components/ui/skeleton";
import { BillingCard } from "@/components/billing-card";

export default function Settings() {
  const { companyId } = useAppContext();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: company, isLoading, isError, refetch } = useGetCompany(
    companyId!,
    { query: { enabled: !!companyId, queryKey: getGetCompanyQueryKey(companyId!) } }
  );

  const updateCompany = useUpdateCompany();

  const [formData, setFormData] = useState({
    name: "",
    industry: "",
    website: "",
    logoUrl: ""
  });

  useEffect(() => {
    if (company) {
      setFormData({
        name: company.name || "",
        industry: company.industry || "",
        website: company.website || "",
        logoUrl: company.logoUrl || ""
      });
    }
  }, [company]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateCompany.mutate({
      companyId: companyId!,
      data: formData
    }, {
      onSuccess: () => {
        toast({ title: "Settings saved successfully." });
        queryClient.invalidateQueries({ queryKey: getGetCompanyQueryKey(companyId!) });
        queryClient.invalidateQueries({ queryKey: getListCompaniesQueryKey() });
      },
      onError: () => {
        toast({ title: "Failed to save settings.", variant: "destructive" });
      }
    });
  };

  if (isLoading) return <div className="p-8"><Skeleton className="h-64 rounded-lg" /></div>;

  if (isError) {
    return (
      <PageTransition className="p-8 max-w-3xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Workspace Settings</h1>
          <p className="text-muted-foreground mt-1">Manage your company's profile and preferences.</p>
        </div>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Failed to load settings</AlertTitle>
          <AlertDescription className="flex items-center gap-3">
            <span>Something went wrong while fetching your workspace.</span>
            <button
              onClick={() => refetch()}
              className="underline font-medium hover:opacity-80"
            >
              Try again
            </button>
          </AlertDescription>
        </Alert>
      </PageTransition>
    );
  }

  return (
    <PageTransition className="p-8 max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Workspace Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your company's profile and preferences.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Company Profile</CardTitle>
          <CardDescription>Update your company details.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Company Name</label>
                <input 
                  type="text" 
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  className="w-full p-2 border rounded-md"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Industry</label>
                <input 
                  type="text" 
                  value={formData.industry}
                  onChange={e => setFormData({ ...formData, industry: e.target.value })}
                  className="w-full p-2 border rounded-md"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Website URL</label>
                <input 
                  type="url" 
                  value={formData.website}
                  onChange={e => setFormData({ ...formData, website: e.target.value })}
                  className="w-full p-2 border rounded-md"
                  placeholder="https://example.com"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Logo URL</label>
                <input 
                  type="url" 
                  value={formData.logoUrl}
                  onChange={e => setFormData({ ...formData, logoUrl: e.target.value })}
                  className="w-full p-2 border rounded-md"
                  placeholder="https://example.com/logo.png"
                />
              </div>
            </div>
            
            <div className="flex justify-end pt-4 border-t">
              <button 
                type="submit" 
                disabled={updateCompany.isPending}
                className="bg-primary text-primary-foreground px-6 py-2 rounded-md font-medium disabled:opacity-50"
              >
                {updateCompany.isPending ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </CardContent>
      </Card>

      {companyId && (
        <BillingCard companyId={companyId} role={company?.role ?? null} />
      )}
    </PageTransition>
  );
}
