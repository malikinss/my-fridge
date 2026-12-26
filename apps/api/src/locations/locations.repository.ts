import { and, asc, eq } from "drizzle-orm";
import type { LocationItem } from "@my-fridge/shared";
import type { Db } from "../db";
import { locations } from "../schema";

// The repository is the only place that talks to the locations table.
// Every query is limited to one household: the household_id filter
// is what keeps one family's data away from another.

const columns = {
  id: locations.id,
  householdId: locations.householdId,
  name: locations.name,
  kind: locations.kind,
};

export type NewLocation = Omit<LocationItem, "id">;
// "| undefined" because Zod gives us optional fields that may be missing.
export type LocationChanges = {
  name?: LocationItem["name"] | undefined;
  kind?: LocationItem["kind"] | undefined;
};

// One location, only if it belongs to this household.
function inHousehold(householdId: string, id: string) {
  return and(eq(locations.householdId, householdId), eq(locations.id, id));
}

export async function findAllLocations(
  db: Db,
  householdId: string,
): Promise<LocationItem[]> {
  return db
    .select(columns)
    .from(locations)
    .where(eq(locations.householdId, householdId))
    .orderBy(asc(locations.name));
}

export async function insertLocation(
  db: Db,
  data: NewLocation,
): Promise<LocationItem | undefined> {
  const [row] = await db.insert(locations).values(data).returning(columns);
  return row;
}

export async function updateLocation(
  db: Db,
  householdId: string,
  id: string,
  changes: LocationChanges,
): Promise<LocationItem | undefined> {
  const [row] = await db
    .update(locations)
    .set(changes)
    .where(inHousehold(householdId, id))
    .returning(columns);
  return row;
}

export async function deleteLocation(
  db: Db,
  householdId: string,
  id: string,
): Promise<boolean> {
  const rows = await db
    .delete(locations)
    .where(inHousehold(householdId, id))
    .returning({ id: locations.id });
  return rows.length > 0;
}
