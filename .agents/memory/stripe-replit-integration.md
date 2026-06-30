---
name: Replit Stripe integration gotchas
description: Connection credential field names and the esbuild bundling pitfall for stripe-replit-sync.
---

# Replit Stripe connection — credential field names

The Stripe connector's connection settings (fetched from
`https://${REPLIT_CONNECTORS_HOSTNAME}/api/v2/connection?include_secrets=true&connector_names=stripe`,
auth header `X_REPLIT_TOKEN`) expose these `items[0].settings` keys:
`account_id`, `secret` (the `sk_...` secret key), `publishable` (`pk_...`), `mcp`, `claim_url`.

**There is NO `secret_key` and NO `webhook_secret` field.** The Stripe skill's
`code-templates.md` is stale — it reads `settings.secret_key` / `settings.webhook_secret`,
which are always undefined, so init fails with "missing secret key". Use `settings.secret`.

The webhook secret is not in settings and `webhook_config` is null — the managed webhook
created by `stripe-replit-sync.findOrCreateManagedWebhook()` manages its own secret in the
DB, so you don't need to pass one.

# stripe-replit-sync MUST be externalized in the esbuild bundle

`runMigrations()` loads its migration SQL files from `path.resolve(__dirname, "./migrations")`
inside the package. When the api-server is bundled by esbuild (`build.mjs` → single
`dist/index.mjs`, with a banner that sets `__dirname` to the dist dir), that path becomes
`dist/migrations`, which doesn't exist. `runMigrations` then **silently skips** (no error) and
no `stripe.*` tables are created. The first symptom is later: `relation "stripe.accounts" does
not exist` during `findOrCreateManagedWebhook`/`upsertAccount`, surfaced as a generic
"Stripe is not configured" warning.

**Fix:** add `"stripe-replit-sync"` to the esbuild `external` array in
`artifacts/api-server/build.mjs` so it loads from node_modules at runtime (its `__dirname`
then points at the real package dir with `./migrations`). Verify with
`SELECT table_name FROM information_schema.tables WHERE table_schema='stripe'` — expect ~29
tables. Any bundled dependency that reads sibling data files via `__dirname` needs the same.
