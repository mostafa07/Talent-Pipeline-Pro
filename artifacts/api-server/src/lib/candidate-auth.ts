import crypto from "crypto";
import { type Request, type Response } from "express";
import { db, sessionsTable, candidateAccountsTable } from "@workspace/db";
import type { CandidateAccount } from "@workspace/db";
import { eq } from "drizzle-orm";

export const CANDIDATE_SESSION_COOKIE = "candidate_sid";
export const CANDIDATE_SESSION_TTL = 30 * 24 * 60 * 60 * 1000;

interface CandidateSessionData {
  candidateAccountId: number;
}

const SCRYPT_KEYLEN = 64;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto
    .scryptSync(password, salt, SCRYPT_KEYLEN)
    .toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN);
  const hashBuf = Buffer.from(hash, "hex");
  if (hashBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(hashBuf, derived);
}

export async function createCandidateSession(
  candidateAccountId: number,
): Promise<string> {
  const sid = crypto.randomBytes(32).toString("hex");
  const data: CandidateSessionData = { candidateAccountId };
  await db.insert(sessionsTable).values({
    sid,
    sess: data as unknown as Record<string, unknown>,
    expire: new Date(Date.now() + CANDIDATE_SESSION_TTL),
  });
  return sid;
}

export async function getCandidateSession(
  sid: string,
): Promise<CandidateSessionData | null> {
  const [row] = await db
    .select()
    .from(sessionsTable)
    .where(eq(sessionsTable.sid, sid));

  if (!row || row.expire < new Date()) {
    if (row) await deleteCandidateSession(sid);
    return null;
  }

  const sess = row.sess as unknown as CandidateSessionData;
  if (!sess?.candidateAccountId) return null;
  return sess;
}

export async function deleteCandidateSession(sid: string): Promise<void> {
  await db.delete(sessionsTable).where(eq(sessionsTable.sid, sid));
}

export function setCandidateCookie(res: Response, sid: string): void {
  res.cookie(CANDIDATE_SESSION_COOKIE, sid, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: CANDIDATE_SESSION_TTL,
  });
}

export async function clearCandidateCookie(
  res: Response,
  sid?: string,
): Promise<void> {
  if (sid) await deleteCandidateSession(sid);
  res.clearCookie(CANDIDATE_SESSION_COOKIE, { path: "/" });
}

export function getCandidateSessionId(req: Request): string | undefined {
  return req.cookies?.[CANDIDATE_SESSION_COOKIE];
}

export async function requireCandidate(
  req: Request,
  res: Response,
): Promise<CandidateAccount | null> {
  const sid = getCandidateSessionId(req);
  if (!sid) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }
  const session = await getCandidateSession(sid);
  if (!session) {
    await clearCandidateCookie(res, sid);
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }
  const [account] = await db
    .select()
    .from(candidateAccountsTable)
    .where(eq(candidateAccountsTable.id, session.candidateAccountId))
    .limit(1);
  if (!account) {
    await clearCandidateCookie(res, sid);
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }
  return account;
}
