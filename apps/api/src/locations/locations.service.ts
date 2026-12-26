import type { LocationItem } from "@my-fridge/shared";
import type { Db } from "../db";
import { BadRequestError, ConflictError, NotFoundError } from "../lib/errors";
import { postgresErrorCode } from "../lib/postgres";
import * as repository from "./locations.repository";
import type { LocationChanges, NewLocation } from "./locations.repository";

// The service holds the rules: what counts as "not found",
// what to do when the database refuses. It knows nothing about HTTP.

export function listLocations(
  db: Db,
  householdId: string,
): Promise<LocationItem[]> {
  return repository.findAllLocations(db, householdId);
}

export async function createLocation(
  db: Db,
  data: NewLocation,
): Promise<LocationItem> {
  try {
    const location = await repository.insertLocation(db, data);
    if (!location) {
      throw new Error("Insert returned no rows");
    }
    return location;
  } catch (error) {
    if (postgresErrorCode(error) === "23503") {
      throw new BadRequestError("Household not found");
    }
    throw error;
  }
}

export async function renameOrRetypeLocation(
  db: Db,
  householdId: string,
  id: string,
  changes: LocationChanges,
): Promise<LocationItem> {
  const location = await repository.updateLocation(
    db,
    householdId,
    id,
    changes,
  );
  if (!location) {
    throw new NotFoundError("Location not found");
  }
  return location;
}

export async function removeLocation(
  db: Db,
  householdId: string,
  id: string,
): Promise<void> {
  let deleted: boolean;
  try {
    deleted = await repository.deleteLocation(db, householdId, id);
  } catch (error) {
    const code = postgresErrorCode(error);
    if (code === "23001" || code === "23503") {
      throw new ConflictError(
        "Location still has stock. Move or remove it first",
      );
    }
    throw error;
  }
  if (!deleted) {
    throw new NotFoundError("Location not found");
  }
}
