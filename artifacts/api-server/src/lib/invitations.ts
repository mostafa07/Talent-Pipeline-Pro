import { db, membersTable, invitationsTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";

/**
 * Apply any pending invitations for a freshly signed-in user. Invitations are
 * matched by normalized email; for each one we create a membership (if the user
 * is not already a member of that company) and then clear all invitations for
 * that email.
 */
export async function applyPendingInvitations(
  userId: string,
  email: string | null,
): Promise<void> {
  if (!email) return;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return;

  const invites = await db
    .select()
    .from(invitationsTable)
    .where(eq(invitationsTable.email, normalized));
  if (invites.length === 0) return;

  for (const invite of invites) {
    const existing = await db
      .select()
      .from(membersTable)
      .where(
        and(
          eq(membersTable.companyId, invite.companyId),
          eq(membersTable.userId, userId),
        ),
      )
      .limit(1);

    if (existing.length === 0) {
      await db.insert(membersTable).values({
        companyId: invite.companyId,
        userId,
        role: invite.role,
      });
    }
  }

  await db
    .delete(invitationsTable)
    .where(eq(invitationsTable.email, normalized));
}

/** Test-only alias to exercise the invitation flow without the OIDC callback. */
export const applyPendingInvitationsForTest = applyPendingInvitations;
