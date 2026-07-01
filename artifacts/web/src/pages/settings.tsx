import React, { useState, useEffect } from "react";
import { useGetCompany, useUpdateCompany, getGetCompanyQueryKey, getListCompaniesQueryKey } from "@workspace/api-client-react";
import { useAppContext } from "@/lib/context";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { PageTransition } from "@/lib/motion";
import { Skeleton } from "@/components/ui/skeleton";
import { BillingCard } from "@/components/billing-card";
import { PageHeader } from "@/components/page-header";
import { ErrorState } from "@/components/ui/error-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
        <PageHeader
          title="Workspace Settings"
          description="Manage your company's profile and preferences."
        />
        <ErrorState
          title="Failed to load settings"
          description="Something went wrong while fetching your workspace."
          onRetry={() => refetch()}
        />
      </PageTransition>
    );
  }

  return (
    <PageTransition className="p-8 max-w-3xl mx-auto space-y-8">
      <PageHeader
        title="Workspace Settings"
        description="Manage your company's profile and preferences."
      />

      <Card>
        <CardHeader>
          <CardTitle>Company Profile</CardTitle>
          <CardDescription>Update your company details.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="company-name">Company Name</Label>
                <Input
                  id="company-name"
                  type="text"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="company-industry">Industry</Label>
                <Input
                  id="company-industry"
                  type="text"
                  value={formData.industry}
                  onChange={e => setFormData({ ...formData, industry: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="company-website">Website URL</Label>
                <Input
                  id="company-website"
                  type="url"
                  value={formData.website}
                  onChange={e => setFormData({ ...formData, website: e.target.value })}
                  placeholder="https://example.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="company-logo">Logo URL</Label>
                <Input
                  id="company-logo"
                  type="url"
                  value={formData.logoUrl}
                  onChange={e => setFormData({ ...formData, logoUrl: e.target.value })}
                  placeholder="https://example.com/logo.png"
                />
              </div>
            </div>
            
            <div className="flex justify-end pt-4 border-t">
              <Button type="submit" isLoading={updateCompany.isPending}>
                {updateCompany.isPending ? "Saving..." : "Save Changes"}
              </Button>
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
