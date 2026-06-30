import express, { type Express } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { authMiddleware } from "./middlewares/authMiddleware";
import { getStripeSync, isStripeReady } from "./lib/stripe";
import { refreshCompanyByCustomer } from "./lib/billing";

const app: Express = express();

// Stripe webhook must run BEFORE express.json so it receives the raw Buffer
// required for signature verification.
app.post(
  "/api/stripe/webhook",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    if (!isStripeReady()) {
      res.status(503).json({ error: "Stripe is not configured" });
      return;
    }
    const signature = req.headers["stripe-signature"];
    if (!signature) {
      res.status(400).json({ error: "Missing stripe-signature" });
      return;
    }
    if (!Buffer.isBuffer(req.body)) {
      logger.error("Stripe webhook body is not a Buffer; check middleware order");
      res.status(500).json({ error: "Webhook processing error" });
      return;
    }
    try {
      const sig = Array.isArray(signature) ? signature[0] : signature;
      const sync = await getStripeSync();
      await sync.processWebhook(req.body, sig);

      try {
        const event = JSON.parse(req.body.toString("utf8")) as {
          data?: { object?: { customer?: string | { id?: string } } };
        };
        const customer = event.data?.object?.customer;
        const customerId =
          typeof customer === "string" ? customer : customer?.id;
        if (customerId) {
          await refreshCompanyByCustomer(customerId);
        }
      } catch (err) {
        logger.warn({ err }, "Could not refresh company plan from webhook");
      }

      res.status(200).json({ received: true });
    } catch (err) {
      logger.error({ err }, "Stripe webhook error");
      res.status(400).json({ error: "Webhook processing error" });
    }
  },
);

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors({ credentials: true, origin: true }));
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(authMiddleware);

app.use("/api", router);

export default app;
