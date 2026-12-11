import { asc, eq } from "drizzle-orm";
import type { LocationItem } from "@my-fridge/shared";
import type { Db } from "../db";
import { locations } from "../schema";

// The repository is the only place that talks to the locations table.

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

export async function findAllLocations(db: Db): Promise<LocationItem[]> {
  return db.select(columns).from(locations).orderBy(asc(locations.name));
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
  id: string,
  changes: LocationChanges,
): Promise<LocationItem | undefined> {
  const [row] = await db
    .update(locations)
    .set(changes)
    .where(eq(locations.id, id))
    .returning(columns);
  return row;
}

export async function deleteLocation(db: Db, id: string): Promise<boolean> {
  const rows = await db
    .delete(locations)
    .where(eq(locations.id, id))
    .returning({ id: locations.id });
  return rows.length > 0;
}
