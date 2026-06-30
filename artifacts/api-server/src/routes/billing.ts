import { Router, type IRouter } from "express";
import { db, companiesTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  GetBillingParams,
  GetBillingResponse,
  CreateCheckoutSessionParams,
  CreateCheckoutSessionResponse,
  CreateBillingPortalSessionParams,
  CreateBillingPortalSessionResponse,
} from "@workspace/api-zod";
import { requireMember, requireAdminMember, isDemoCompany } from "../lib/ats";
import {
  getUncachableStripeClient,
  ensureProPriceId,
  isStripeReady,
} from "../lib/stripe";
import { refreshCompanyBilling } from "../lib/billing";

const router: IRouter = Router();

function webBaseUrl(): string {
  const domain = process.env["REPLIT_DOMAINS"]?.split(",")[0];
  return domain ? `https://${domain}` : "";
}

router.get("/companies/:companyId/billing", async (req, res) => {
  const { companyId } = GetBillingParams.parse(req.params);
  const member = await requireMember(req, res, companyId);
  if (!member) return;

  const billing = await refreshCompanyBilling(companyId);

  res.json(
    GetBillingResponse.parse({
      plan: billing.plan,
      status: billing.status,
      stripeConfigured: isStripeReady(),
      cancelAtPeriodEnd: billing.cancelAtPeriodEnd,
      currentPeriodEnd: billing.currentPeriodEnd,
    }),
  );
});

router.post("/companies/:companyId/billing/checkout", async (req, res) => {
  const { companyId } = CreateCheckoutSessionParams.parse(req.params);
  const member = await requireAdminMember(req, res, companyId);
  if (!member) return;

  if (await isDemoCompany(companyId)) {
    res.status(400).json({
      error: "The shared demo workspace already has full access and cannot change its plan.",
    });
    return;
  }

  if (!isStripeReady()) {
    res.status(503).json({
      error:
        "Billing is not configured. Connect the Stripe integration to enable upgrades.",
    });
    return;
  }

  const [company] = await db
    .select()
    .from(companiesTable)
    .where(eq(companiesTable.id, companyId))
    .limit(1);
  if (!company) {
    res.status(404).json({ error: "Company not found" });
    return;
  }

  try {
    const stripe = await getUncachableStripeClient();

    let customerId = company.stripeCustomerId;
    if (!customerId) {
      const [user] = await db
        .select()
        .from(usersTable)
        .where(eq(usersTable.id, member.userId))
        .limit(1);
      const customer = await stripe.customers.create({
        email: user?.email ?? undefined,
        name: company.name,
        metadata: { companyId: String(companyId) },
      });
      customerId = customer.id;
      await db
        .update(companiesTable)
        .set({ stripeCustomerId: customerId })
        .where(eq(companiesTable.id, companyId));
    }

    const priceId = await ensureProPriceId();
    const base = webBaseUrl() || `${req.protocol}://${req.get("host")}`;

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${base}/settings?billing=success`,
      cancel_url: `${base}/settings?billing=cancel`,
    });

    if (!session.url) {
      res.status(502).json({ error: "Stripe did not return a checkout URL" });
      return;
    }

    res.json(CreateCheckoutSessionResponse.parse({ url: session.url }));
  } catch (err) {
    req.log.error({ err }, "Failed to create checkout session");
    res.status(502).json({ error: "Could not start checkout" });
  }
});

router.post("/companies/:companyId/billing/portal", async (req, res) => {
  const { companyId } = CreateBillingPortalSessionParams.parse(req.params);
  const member = await requireAdminMember(req, res, companyId);
  if (!member) return;

  if (await isDemoCompany(companyId)) {
    res.status(400).json({
      error: "The shared demo workspace already has full access and has no billing to manage.",
    });
    return;
  }

  if (!isStripeReady()) {
    res.status(503).json({
      error:
        "Billing is not configured. Connect the Stripe integration to manage subscriptions.",
    });
    return;
  }

  const [company] = await db
    .select()
    .from(companiesTable)
    .where(eq(companiesTable.id, companyId))
    .limit(1);
  if (!company?.stripeCustomerId) {
    res
      .status(400)
      .json({ error: "No billing account exists for this company yet" });
    return;
  }

  try {
    const stripe = await getUncachableStripeClient();
    const base = webBaseUrl() || `${req.protocol}://${req.get("host")}`;
    const session = await stripe.billingPortal.sessions.create({
      customer: company.stripeCustomerId,
      return_url: `${base}/settings`,
    });
    res.json(CreateBillingPortalSessionResponse.parse({ url: session.url }));
  } catch (err) {
    req.log.error({ err }, "Failed to create billing portal session");
    res.status(502).json({ error: "Could not open billing portal" });
  }
});

export default router;
