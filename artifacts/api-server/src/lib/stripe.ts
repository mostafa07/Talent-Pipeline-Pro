import Stripe from "stripe";
import { StripeSync, runMigrations } from "stripe-replit-sync";
import { logger } from "./logger";

let stripeReady = false;

export function isStripeReady(): boolean {
  return stripeReady;
}

async function getStripeCredentials(): Promise<{
  secretKey: string;
  webhookSecret?: string;
}> {
  const hostname = process.env["REPLIT_CONNECTORS_HOSTNAME"];
  const xReplitToken = process.env["REPL_IDENTITY"]
    ? "repl " + process.env["REPL_IDENTITY"]
    : process.env["WEB_REPL_RENEWAL"]
      ? "depl " + process.env["WEB_REPL_RENEWAL"]
      : null;

  if (!hostname || !xReplitToken) {
    throw new Error(
      "Missing Replit environment variables. Ensure the Stripe integration is connected via the Integrations tab.",
    );
  }

  const resp = await fetch(
    `https://${hostname}/api/v2/connection?include_secrets=true&connector_names=stripe`,
    {
      headers: { Accept: "application/json", X_REPLIT_TOKEN: xReplitToken },
      signal: AbortSignal.timeout(10_000),
    },
  );

  if (!resp.ok) {
    throw new Error(
      `Failed to fetch Stripe credentials: ${resp.status} ${resp.statusText}`,
    );
  }

  const data = (await resp.json()) as {
    items?: Array<{
      settings?: { secret?: string; webhook_secret?: string };
    }>;
  };
  const settings = data.items?.[0]?.settings;

  if (!settings?.secret) {
    throw new Error(
      "Stripe integration not connected or missing secret key. Connect Stripe via the Integrations tab first.",
    );
  }

  return {
    secretKey: settings.secret,
    webhookSecret: settings.webhook_secret,
  };
}

export async function getUncachableStripeClient(): Promise<Stripe> {
  const { secretKey } = await getStripeCredentials();
  return new Stripe(secretKey);
}

export async function getStripeSync(): Promise<StripeSync> {
  const databaseUrl = process.env["DATABASE_URL"];
  if (!databaseUrl) {
    throw new Error("DATABASE_URL environment variable is required");
  }

  const { secretKey, webhookSecret } = await getStripeCredentials();
  return new StripeSync({
    poolConfig: { connectionString: databaseUrl },
    stripeSecretKey: secretKey,
    stripeWebhookSecret: webhookSecret ?? "",
  });
}

const PRO_PLAN_NAME = "TalentFlow PRO";
const PRO_PLAN_AMOUNT = 4900;

/**
 * Ensures a "TalentFlow PRO" product with a monthly recurring price exists in
 * Stripe, returning the active price id. Idempotent.
 */
export async function ensureProPriceId(): Promise<string> {
  const stripe = await getUncachableStripeClient();

  const existing = await stripe.products.search({
    query: `name:'${PRO_PLAN_NAME}' AND active:'true'`,
  });

  let productId: string;
  if (existing.data.length > 0) {
    productId = existing.data[0].id;
  } else {
    const product = await stripe.products.create({
      name: PRO_PLAN_NAME,
      description: "TalentFlow PRO — unlocks Head Hunting AI sourcing.",
    });
    productId = product.id;
  }

  const prices = await stripe.prices.list({
    product: productId,
    active: true,
    type: "recurring",
    limit: 10,
  });
  const monthly = prices.data.find(
    (p) => p.recurring?.interval === "month" && p.unit_amount === PRO_PLAN_AMOUNT,
  );
  if (monthly) return monthly.id;

  const price = await stripe.prices.create({
    product: productId,
    unit_amount: PRO_PLAN_AMOUNT,
    currency: "usd",
    recurring: { interval: "month" },
  });
  return price.id;
}

/**
 * Initializes the Stripe schema, managed webhook, and a background backfill.
 * Gracefully degrades (logs a warning, leaves stripeReady=false) when Stripe is
 * not connected so the rest of the API keeps serving requests.
 */
export async function initStripe(): Promise<void> {
  const databaseUrl = process.env["DATABASE_URL"];
  if (!databaseUrl) {
    logger.warn("DATABASE_URL missing; skipping Stripe initialization");
    return;
  }

  try {
    await runMigrations({ databaseUrl });

    const stripeSync = await getStripeSync();

    const domain = process.env["REPLIT_DOMAINS"]?.split(",")[0];
    if (domain) {
      const webhookBaseUrl = `https://${domain}`;
      await stripeSync.findOrCreateManagedWebhook(
        `${webhookBaseUrl}/api/stripe/webhook`,
      );
    } else {
      logger.warn("REPLIT_DOMAINS missing; skipping managed webhook setup");
    }

    stripeReady = true;
    logger.info("Stripe billing initialized");

    stripeSync
      .syncBackfill()
      .then(() => logger.info("Stripe data backfill complete"))
      .catch((err) => logger.error({ err }, "Stripe backfill failed"));
  } catch (err) {
    logger.warn(
      { err: err instanceof Error ? err.message : String(err) },
      "Stripe is not configured; billing features are disabled until the Stripe integration is connected",
    );
  }
}
