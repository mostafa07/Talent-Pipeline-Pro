---
name: Connector OAuth token at runtime
description: How api-server reaches a Replit connector's OAuth token outside the code_execution sandbox.
---
In server (api-server) runtime code, `listConnections()` is NOT available (that's a
code_execution-sandbox helper). Fetch the connector token directly from the connectors
proxy:

- URL: `https://${REPLIT_CONNECTORS_HOSTNAME}/api/v2/connection?include_secrets=true&connector_names=<name>`
- Header `X_REPLIT_TOKEN`: `"repl " + REPL_IDENTITY` (dev) or `"depl " + WEB_REPL_RENEWAL` (deploy)
- Token at `items[0].settings.access_token` (fallback `items[0].settings.oauth.credentials.access_token`)
- Gmail connector name is `google-mail`; send via Gmail REST `users/me/messages/send` with a base64url RFC822 `raw` (no googleapis dep needed, just google-auth-library/fetch).

**Why:** The credential proxy returns nothing for this Repl until the user finishes
`proposeIntegration` (platform-side binding). If they dismiss the OAuth flow, design the
caller to degrade gracefully (record failure) rather than throw.

**How to apply:** Keep the send helper returning {ok}|{ok:false,error} and never throw, so
a missing/dismissed integration surfaces as a recorded failure, not a 500.
