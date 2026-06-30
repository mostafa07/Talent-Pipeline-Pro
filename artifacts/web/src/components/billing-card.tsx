import React, { useEffect } from "react";
import {
  useGetBilling,
  getGetBillingQueryKey,
  useCreateCheckoutSession,
  useCreateBillingPortalSession,
  getGetCompanyQueryKey,
  getListCompaniesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const PRO_FEATURES = [
  "Head Hunting AI — source external candidates for any job",
  "AI ranking of sourced profiles against the role",
  "One-click import of sourced candidates into your pipeline",
];

export function BillingCard({
  companyId,
  role,
}: {
  companyId: number;
  role: string | null;
}) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const isAdmin = role === "admin";

  const { data: billing, isLoading } = useGetBilling(companyId, {
    query: { queryKey: getGetBillingQueryKey(companyId) },
  });

  const checkout = useCreateCheckoutSession();
  const portal = useCreateBillingPortalSession();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get("billing");
    if (status === "success") {
      toast({ title: "Subscription updated. Welcome to PRO." });
      queryClient.invalidateQueries({ queryKey: getGetBillingQueryKey(companyId) });
      queryClient.invalidateQueries({ queryKey: getGetCompanyQueryKey(companyId) });
      queryClient.invalidateQueries({ queryKey: getListCompaniesQueryKey() });
    } else if (status === "cancel") {
      toast({ title: "Checkout canceled." });
    }
    if (status) {
      params.delete("billing");
      const qs = params.toString();
      window.history.replaceState(
        {},
        "",
        window.location.pathname + (qs ? `?${qs}` : ""),
      );
    }
  }, [companyId, queryClient, toast]);

  const isPro = billing?.plan === "pro";

  const handleUpgrade = () => {
    checkout.mutate(
      { companyId },
      {
        onSuccess: (res) => {
          window.location.href = res.url;
        },
        onError: () =>
          toast({
            title: "Could not start checkout.",
            variant: "destructive",
          }),
      },
    );
  };

  const handleManage = () => {
    portal.mutate(
      { companyId },
      {
        onSuccess: (res) => {
          window.location.href = res.url;
        },
        onError: () =>
          toast({
            title: "Could not open billing portal.",
            variant: "destructive",
          }),
      },
    );
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              Plan &amp; Billing
            </CardTitle>
            <CardDescription>
              Manage your workspace subscription.
            </CardDescription>
          </div>
          <Badge variant={isPro ? "default" : "secondary"}>
            {isLoading ? "..." : isPro ? "PRO" : "Free"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="rounded-lg border p-4">
          <div className="flex items-center gap-2 font-medium">
            <Sparkles className="w-4 h-4 text-primary" />
            TalentFlow PRO
          </div>
          <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
            {PRO_FEATURES.map((f) => (
              <li key={f} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary flex-shrink-0" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>

        {billing && !billing.stripeConfigured && (
          <p className="text-sm text-muted-foreground">
            Billing is not yet configured for this server. Connect Stripe to
            enable upgrades.
          </p>
        )}

        {isPro ? (
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {billing?.cancelAtPeriodEnd
                ? "Your PRO plan is set to cancel at the end of the billing period."
                : "Your workspace is on the PRO plan."}
            </p>
            {isAdmin && (
              <button
                onClick={handleManage}
                disabled={portal.isPending}
                className="px-4 py-2 border rounded-md text-sm font-medium hover:bg-muted disabled:opacity-50"
              >
                {portal.isPending ? "Opening..." : "Manage subscription"}
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Upgrade to unlock Head Hunting AI.
            </p>
            {isAdmin ? (
              <button
                onClick={handleUpgrade}
                disabled={checkout.isPending || !billing?.stripeConfigured}
                className="bg-primary text-primary-foreground px-5 py-2 rounded-md text-sm font-medium hover:opacity-90 disabled:opacity-50"
              >
                {checkout.isPending ? "Redirecting..." : "Upgrade to PRO"}
              </button>
            ) : (
              <span className="text-sm text-muted-foreground">
                Ask an admin to upgrade.
              </span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
