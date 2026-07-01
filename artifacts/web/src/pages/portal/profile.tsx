import React, { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useUpdateCandidateProfile,
  getGetCandidateProfileQueryKey,
  getGetCandidateAccountQueryKey,
} from "@workspace/api-client-react";
import { useCandidateAuth } from "@/lib/candidate-context";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { PageHeader } from "@/components/page-header";
import { PageTransition } from "@/lib/motion";

export default function CandidateProfile() {
  const { account, refresh } = useCandidateAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const update = useUpdateCandidateProfile();

  const [form, setForm] = useState({
    phone: "",
    currentTitle: "",
    currentCompany: "",
    location: "",
    linkedinUrl: "",
  });

  useEffect(() => {
    if (account) {
      setForm({
        phone: account.phone || "",
        currentTitle: account.currentTitle || "",
        currentCompany: account.currentCompany || "",
        location: account.location || "",
        linkedinUrl: account.linkedinUrl || "",
      });
    }
  }, [account]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    update.mutate(
      { data: form },
      {
        onSuccess: async () => {
          toast({ title: "Profile updated." });
          queryClient.invalidateQueries({ queryKey: getGetCandidateProfileQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetCandidateAccountQueryKey() });
          await refresh();
        },
        onError: () => toast({ title: "Failed to update profile.", variant: "destructive" }),
      },
    );
  };

  return (
    <PageTransition className="p-8 max-w-3xl mx-auto space-y-8">
      <PageHeader
        className="mb-0"
        title="Profile"
        description="Keep your details current — they're shared with hiring teams when you apply."
      />

      <Card>
        <CardHeader>
          <CardTitle>Personal details</CardTitle>
          <CardDescription>
            Name and email are set from your account: {account?.firstName} {account?.lastName} (
            {account?.email}).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <Label htmlFor="profile-phone">Phone</Label>
                <Input
                  id="profile-phone"
                  type="tel"
                  value={form.phone}
                  onChange={set("phone")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profile-location">Location</Label>
                <Input
                  id="profile-location"
                  type="text"
                  value={form.location}
                  onChange={set("location")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profile-current-title">Current title</Label>
                <Input
                  id="profile-current-title"
                  type="text"
                  value={form.currentTitle}
                  onChange={set("currentTitle")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profile-current-company">Current company</Label>
                <Input
                  id="profile-current-company"
                  type="text"
                  value={form.currentCompany}
                  onChange={set("currentCompany")}
                />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="profile-linkedin">LinkedIn URL</Label>
                <Input
                  id="profile-linkedin"
                  type="url"
                  value={form.linkedinUrl}
                  onChange={set("linkedinUrl")}
                  placeholder="https://linkedin.com/in/you"
                />
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t">
              <Button type="submit" isLoading={update.isPending}>
                {update.isPending ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </PageTransition>
  );
}
