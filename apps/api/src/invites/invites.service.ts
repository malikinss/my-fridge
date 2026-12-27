import type { HouseholdItem, InviteItem } from "@my-fridge/shared";
import type { Db } from "../db";
import { findMemberRole } from "../households/households.repository";
import { NotFoundError } from "../lib/errors";
import { createInviteToken, hashInviteToken } from "./invite-token";
import * as repository from "./invites.repository";

// An invite works for 7 days. After that the owner makes a new one.
export const INVITE_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

// Makes a new invite. The token goes back to the caller once and is
// never stored: the database gets only its hash.
export async function createInvite(
  db: Db,
  householdId: string,
  userId: string,
  now: Date = new Date(),
): Promise<InviteItem> {
  const token = createInviteToken();
  const invite = await repository.insertInvite(db, {
    householdId,
    tokenHash: await hashInviteToken(token),
    createdBy: userId,
    expiresAt: new Date(now.getTime() + INVITE_LIFETIME_MS),
  });
  if (!invite) {
    throw new Error("Insert returned no rows");
  }
  return { token, expiresAt: invite.expiresAt.toISOString() };
}

// Puts the user into the household of the invite.
// Unknown, used and expired tokens all get the same 404,
// so a stranger cannot learn which tokens ever existed.
export async function acceptInvite(
  db: Db,
  token: string,
  userId: string,
  now: Date = new Date(),
): Promise<HouseholdItem> {
  const invite = await repository.findActiveInvite(
    db,
    await hashInviteToken(token),
    now,
  );
  if (!invite) {
    throw new NotFoundError("Invite not found");
  }

  const household = { id: invite.householdId, name: invite.householdName };

  // Already inside: answer with the household and keep the invite
  // for the person it was meant for.
  const role = await findMemberRole(db, userId, invite.householdId);
  if (role) {
    return { ...household, role };
  }

  const claimed = await repository.markInviteUsed(db, invite.id, userId, now);
  if (!claimed) {
    // Someone else used it between our two queries.
    throw new NotFoundError("Invite not found");
  }

  await repository.insertMember(db, userId, invite.householdId);
  return { ...household, role: "member" };
}
