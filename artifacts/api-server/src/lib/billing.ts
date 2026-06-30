import { db, companiesTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { isStripeReady } from "./stripe";

export type Plan = "free" | "pro";

const ACTIVE_STATUSES = new Set(["active", "trialing"]);

export function planFromStatus(status: string | null | undefined): Plan {
  return status && ACTIVE_STATUSES.has(status) ? "pro" : "free";
}

export type CompanyBilling = {
  plan: Plan;
  status: string | null;
  cancelAtPeriodEnd: boolean | null;
  currentPeriodEnd: string | null;
};

type SubscriptionRow = {
  status?: string | null;
  cancel_at_period_end?: boolean | null;
  current_period_end?: number | string | null;
};

async function latestSubscriptionForCustomer(
  customerId: string,
): Promise<SubscriptionRow | null> {
  const result = await db.execute(
    sql`SELECT status, cancel_at_period_end, current_period_end
        FROM stripe.subscriptions
        WHERE customer = ${customerId}
        ORDER BY created DESC NULLS LAST
        LIMIT 1`,
  );
  return (result.rows[0] as SubscriptionRow | undefined) ?? null;
}

function toIso(value: number | string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const num = typeof value === "string" ? Number(value) : value;
  if (Number.isFinite(num)) {
    return new Date(num * 1000).toISOString();
  }
  return null;
}

/**
 * Re-derives a company's plan from the synced Stripe subscription data and
 * persists it. Falls back to the stored plan when Stripe is not configured.
 */
export async function refreshCompanyBilling(
  companyId: number,
): Promise<CompanyBilling> {
  const [company] = await db
    .select()
    .from(companiesTable)
    .where(eq(companiesTable.id, companyId))
    .limit(1);

  if (!company) {
    return { plan: "free", status: null, cancelAtPeriodEnd: null, currentPeriodEnd: null };
  }

  // The shared demo workspace is permanently PRO; never downgrade it.
  if (company.isDemo === 1) {
    return {
      plan: "pro",
      status: company.subscriptionStatus ?? null,
      cancelAtPeriodEnd: null,
      currentPeriodEnd: null,
    };
  }

  if (!isStripeReady() || !company.stripeCustomerId) {
    return {
      plan: company.plan as Plan,
      status: company.subscriptionStatus ?? null,
      cancelAtPeriodEnd: null,
      currentPeriodEnd: null,
    };
  }

  let sub: SubscriptionRow | null = null;
  try {
    sub = await latestSubscriptionForCustomer(company.stripeCustomerId);
  } catch {
    return {
      plan: company.plan as Plan,
      status: company.subscriptionStatus ?? null,
      cancelAtPeriodEnd: null,
      currentPeriodEnd: null,
    };
  }

  const status = sub?.status ?? null;
  const plan = planFromStatus(status);

  if (plan !== company.plan || status !== company.subscriptionStatus) {
    await db
      .update(companiesTable)
      .set({ plan, subscriptionStatus: status })
      .where(eq(companiesTable.id, companyId));
  }

  return {
    plan,
    status,
    cancelAtPeriodEnd: sub?.cancel_at_period_end ?? null,
    currentPeriodEnd: toIso(sub?.current_period_end),
  };
}

/**
 * Finds the company linked to a Stripe customer id and refreshes its plan.
 */
export async function refreshCompanyByCustomer(
  customerId: string,
): Promise<void> {
  const [company] = await db
    .select({ id: companiesTable.id })
    .from(companiesTable)
    .where(eq(companiesTable.stripeCustomerId, customerId))
    .limit(1);
  if (company) {
    await refreshCompanyBilling(company.id);
  }
}
