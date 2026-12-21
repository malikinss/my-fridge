import type { HouseholdItem } from "@my-fridge/shared";
import type { Db } from "../db";
import * as repository from "./households.repository";

export function listHouseholds(
  db: Db,
  userId: string,
): Promise<HouseholdItem[]> {
  return repository.findHouseholdsForUser(db, userId);
}

// Whoever creates a household becomes its owner.
export async function createHousehold(
  db: Db,
  userId: string,
  name: string,
): Promise<HouseholdItem> {
  const household = await repository.insertHouseholdWithOwner(db, userId, name);
  if (!household) {
    throw new Error("Insert returned no rows");
  }
  return household;
}
