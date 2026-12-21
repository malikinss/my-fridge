import { asc, eq } from "drizzle-orm";
import type { HouseholdItem } from "@my-fridge/shared";
import type { Db } from "../db";
import { households, memberships } from "../schema";

// Households the user belongs to, with the user's role in each.
export async function findHouseholdsForUser(
  db: Db,
  userId: string,
): Promise<HouseholdItem[]> {
  return db
    .select({
      id: households.id,
      name: households.name,
      role: memberships.role,
    })
    .from(memberships)
    .innerJoin(households, eq(memberships.householdId, households.id))
    .where(eq(memberships.userId, userId))
    .orderBy(asc(households.name));
}

// Two inserts that must happen together or not at all.
// db.batch sends them in one transaction: if the second fails,
// the first is rolled back too.
export async function insertHouseholdWithOwner(
  db: Db,
  userId: string,
  name: string,
): Promise<HouseholdItem | undefined> {
  // We pick the id ourselves, so the membership can point to it
  // in the same batch, before the database answers.
  const householdId = crypto.randomUUID();

  const [created] = await db.batch([
    db
      .insert(households)
      .values({ id: householdId, name })
      .returning({ id: households.id, name: households.name }),
    db.insert(memberships).values({ userId, householdId, role: "owner" }),
  ]);

  const [household] = created;
  if (!household) {
    return undefined;
  }
  return { ...household, role: "owner" };
}
