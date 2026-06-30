/**
 * Provider-agnostic candidate sourcing.
 *
 * Head Hunting AI sources external candidate profiles through a small adapter
 * interface so the concrete provider can be swapped without touching callers.
 * The reference adapter below talks to a generic HTTP search API whose endpoint
 * and key are supplied via secrets. If the secrets are absent the feature fails
 * explicitly — it never returns fabricated profiles.
 */

export interface SourcedProfile {
  externalId: string;
  firstName: string;
  lastName: string;
  title: string | null;
  company: string | null;
  location: string | null;
  linkedinUrl: string | null;
  email: string | null;
  summary: string | null;
  skills: string[];
}

export interface SourcingQuery {
  keywords: string;
  location?: string | undefined;
  limit: number;
}

export interface SourcingProvider {
  readonly name: string;
  isConfigured(): boolean;
  search(query: SourcingQuery): Promise<SourcedProfile[]>;
}

export class SourcingNotConfiguredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SourcingNotConfiguredError";
  }
}

function str(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value.trim();
  return null;
}

function splitName(full: string | null): { firstName: string; lastName: string } {
  const parts = (full ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: "Unknown", lastName: "" };
  if (parts.length === 1) return { firstName: parts[0], lastName: "" };
  return { firstName: parts[0], lastName: parts.slice(1).join(" ") };
}

/**
 * Reference adapter for a generic HTTP candidate-search API.
 *
 * Configure with:
 *   CANDIDATE_SEARCH_API_URL — search endpoint (GET, returns JSON)
 *   CANDIDATE_SEARCH_API_KEY — bearer token sent as `Authorization`
 *
 * The endpoint is expected to return either an array of profiles or an object
 * with a `results`/`candidates`/`data` array. Field names are mapped
 * defensively to tolerate provider differences.
 */
class HttpSearchProvider implements SourcingProvider {
  readonly name = "http-search";

  private get url(): string | undefined {
    return process.env["CANDIDATE_SEARCH_API_URL"];
  }
  private get key(): string | undefined {
    return process.env["CANDIDATE_SEARCH_API_KEY"];
  }

  isConfigured(): boolean {
    return Boolean(this.url && this.key);
  }

  async search(query: SourcingQuery): Promise<SourcedProfile[]> {
    if (!this.isConfigured()) {
      throw new SourcingNotConfiguredError(
        "Candidate sourcing provider is not configured. Set CANDIDATE_SEARCH_API_URL and CANDIDATE_SEARCH_API_KEY.",
      );
    }

    const endpoint = new URL(this.url!);
    endpoint.searchParams.set("q", query.keywords);
    if (query.location) endpoint.searchParams.set("location", query.location);
    endpoint.searchParams.set("limit", String(query.limit));

    const resp = await fetch(endpoint.toString(), {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${this.key}`,
      },
      signal: AbortSignal.timeout(20_000),
    });

    if (!resp.ok) {
      throw new Error(
        `Candidate sourcing request failed: ${resp.status} ${resp.statusText}`,
      );
    }

    const payload: unknown = await resp.json();
    const rows: unknown[] = Array.isArray(payload)
      ? payload
      : Array.isArray((payload as { results?: unknown[] })?.results)
        ? (payload as { results: unknown[] }).results
        : Array.isArray((payload as { candidates?: unknown[] })?.candidates)
          ? (payload as { candidates: unknown[] }).candidates
          : Array.isArray((payload as { data?: unknown[] })?.data)
            ? (payload as { data: unknown[] }).data
            : [];

    return rows.map((raw, index) => {
      const r = (raw ?? {}) as Record<string, unknown>;
      const fullName =
        str(r["name"]) ??
        str(r["full_name"]) ??
        ([str(r["first_name"]), str(r["last_name"])]
          .filter(Boolean)
          .join(" ") ||
          null);
      const fromParts =
        str(r["first_name"]) || str(r["last_name"])
          ? {
              firstName: str(r["first_name"]) ?? "Unknown",
              lastName: str(r["last_name"]) ?? "",
            }
          : splitName(fullName);

      const skillsRaw = r["skills"];
      const skills = Array.isArray(skillsRaw)
        ? skillsRaw.map((s) => str(s)).filter((s): s is string => Boolean(s))
        : [];

      return {
        externalId:
          str(r["id"]) ?? str(r["external_id"]) ?? `result-${index}`,
        firstName: fromParts.firstName,
        lastName: fromParts.lastName,
        title: str(r["title"]) ?? str(r["headline"]) ?? str(r["current_title"]),
        company: str(r["company"]) ?? str(r["current_company"]),
        location: str(r["location"]),
        linkedinUrl: str(r["linkedin_url"]) ?? str(r["linkedinUrl"]),
        email: str(r["email"]),
        summary: str(r["summary"]) ?? str(r["bio"]),
        skills,
      };
    });
  }
}

const provider: SourcingProvider = new HttpSearchProvider();

export function getSourcingProvider(): SourcingProvider {
  return provider;
}
