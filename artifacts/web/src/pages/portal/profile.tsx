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
import { useToast } from "@/hooks/use-toast";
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
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Profile</h1>
        <p className="text-muted-foreground mt-1">
          Keep your details current — they're shared with hiring teams when you apply.
        </p>
      </div>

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
              <div className="space-y-2">
                <label className="text-sm font-medium">Phone</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={set("phone")}
                  className="w-full p-2 border rounded-md bg-background"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Location</label>
                <input
                  type="text"
                  value={form.location}
                  onChange={set("location")}
                  className="w-full p-2 border rounded-md bg-background"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Current title</label>
                <input
                  type="text"
                  value={form.currentTitle}
                  onChange={set("currentTitle")}
                  className="w-full p-2 border rounded-md bg-background"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Current company</label>
                <input
                  type="text"
                  value={form.currentCompany}
                  onChange={set("currentCompany")}
                  className="w-full p-2 border rounded-md bg-background"
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium">LinkedIn URL</label>
                <input
                  type="url"
                  value={form.linkedinUrl}
                  onChange={set("linkedinUrl")}
                  className="w-full p-2 border rounded-md bg-background"
                  placeholder="https://linkedin.com/in/you"
                />
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t">
              <Button type="submit" disabled={update.isPending}>
                {update.isPending ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </PageTransition>
  );
}
