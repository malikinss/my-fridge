import { and, eq, gt, isNull } from "drizzle-orm";
import type { Db } from "../db";
import { households, invites, memberships } from "../schema";

export type NewInvite = {
  householdId: string;
  tokenHash: string;
  createdBy: string;
  expiresAt: Date;
};

export type ActiveInvite = {
  id: string;
  householdId: string;
  householdName: string;
};

export async function insertInvite(
  db: Db,
  data: NewInvite,
): Promise<{ expiresAt: Date } | undefined> {
  const [row] = await db
    .insert(invites)
    .values(data)
    .returning({ expiresAt: invites.expiresAt });
  return row;
}

// An invite that can still be used: right hash, not used yet, not expired.
// Joined with households to know the name for the answer.
export async function findActiveInvite(
  db: Db,
  tokenHash: string,
  now: Date,
): Promise<ActiveInvite | undefined> {
  const [row] = await db
    .select({
      id: invites.id,
      householdId: invites.householdId,
      householdName: households.name,
    })
    .from(invites)
    .innerJoin(households, eq(invites.householdId, households.id))
    .where(
      and(
        eq(invites.tokenHash, tokenHash),
        isNull(invites.usedAt),
        gt(invites.expiresAt, now),
      ),
    );
  return row;
}

// Marks the invite as used, but only if nobody used it first.
// "used_at is null" inside the UPDATE is the lock: when two people
// press the link at the same moment, Postgres lets only one UPDATE
// change the row. The other one changes nothing and gets false.
export async function markInviteUsed(
  db: Db,
  id: string,
  userId: string,
  now: Date,
): Promise<boolean> {
  const rows = await db
    .update(invites)
    .set({ usedAt: now, usedBy: userId })
    .where(and(eq(invites.id, id), isNull(invites.usedAt)))
    .returning({ id: invites.id });
  return rows.length > 0;
}

export async function insertMember(
  db: Db,
  userId: string,
  householdId: string,
): Promise<void> {
  await db
    .insert(memberships)
    .values({ userId, householdId, role: "member" })
    .onConflictDoNothing();
}
