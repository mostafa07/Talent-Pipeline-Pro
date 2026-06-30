import { logger } from "./logger";

const GMAIL_CONNECTOR = "google-mail";

type ConnectionSettings = {
  access_token?: string;
  oauth?: { credentials?: { access_token?: string } };
};

function getReplitToken(): string | null {
  if (process.env.REPL_IDENTITY) {
    return "repl " + process.env.REPL_IDENTITY;
  }
  if (process.env.WEB_REPL_RENEWAL) {
    return "depl " + process.env.WEB_REPL_RENEWAL;
  }
  return null;
}

async function getGmailAccessToken(): Promise<string> {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = getReplitToken();

  if (!hostname || !xReplitToken) {
    throw new Error(
      "Email delivery is not configured. Connect an email provider to enable sending.",
    );
  }

  const res = await fetch(
    `https://${hostname}/api/v2/connection?include_secrets=true&connector_names=${GMAIL_CONNECTOR}`,
    {
      headers: {
        Accept: "application/json",
        X_REPLIT_TOKEN: xReplitToken,
      },
    },
  );

  if (!res.ok) {
    throw new Error(
      `Failed to fetch Gmail connection (status ${res.status}).`,
    );
  }

  const data = (await res.json()) as { items?: { settings?: ConnectionSettings }[] };
  const settings = data.items?.[0]?.settings;
  const accessToken =
    settings?.access_token ?? settings?.oauth?.credentials?.access_token;

  if (!accessToken) {
    throw new Error(
      "Email delivery is not configured. Connect an email provider to enable sending.",
    );
  }

  return accessToken;
}

function toBase64Url(value: string): string {
  return Buffer.from(value, "utf-8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function buildRawMessage(opts: {
  to: string;
  subject: string;
  body: string;
}): string {
  const headers = [
    `To: ${opts.to}`,
    `Subject: ${opts.subject}`,
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: 7bit",
  ];
  return toBase64Url(`${headers.join("\r\n")}\r\n\r\n${opts.body}`);
}

export type SendEmailResult =
  | { ok: true }
  | { ok: false; error: string };

export async function sendCandidateEmail(opts: {
  to: string;
  subject: string;
  body: string;
}): Promise<SendEmailResult> {
  try {
    const accessToken = await getGmailAccessToken();
    const raw = buildRawMessage(opts);

    const res = await fetch(
      "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ raw }),
      },
    );

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      let message = `Gmail API error (status ${res.status}).`;
      try {
        const parsed = JSON.parse(detail) as { error?: { message?: string } };
        if (parsed.error?.message) message = parsed.error.message;
      } catch {
        if (detail) message = detail.slice(0, 300);
      }
      logger.error({ status: res.status, detail }, "Failed to send email via Gmail");
      return { ok: false, error: message };
    }

    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unknown error sending email.";
    logger.error({ err }, "Failed to send email via Gmail");
    return { ok: false, error: message };
  }
}
