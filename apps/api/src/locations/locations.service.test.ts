import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LocationItem } from "@my-fridge/shared";
import type { Db } from "../db";
import { BadRequestError, ConflictError, NotFoundError } from "../lib/errors";
import * as repository from "./locations.repository";
import * as service from "./locations.service";

// Replace the real repository with fakes: no database in unit tests.
vi.mock("./locations.repository");

const db = {} as Db;

const fridge: LocationItem = {
  id: "f24475e2-f15b-44b8-93d9-9d228b47eaf2",
  householdId: "0664a89f-43db-4eaf-849f-b0f331835e65",
  name: "Fridge",
  kind: "fridge",
};

// Drizzle wraps a Postgres error and keeps the original in "cause".
function postgresError(code: string) {
  return new Error("Query failed", { cause: { code } });
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("createLocation", () => {
  it("returns the new location", async () => {
    vi.mocked(repository.insertLocation).mockResolvedValue(fridge);

    const result = await service.createLocation(db, {
      householdId: fridge.householdId,
      name: "Fridge",
      kind: "fridge",
    });

    expect(result).toEqual(fridge);
  });

  it("turns a missing household into BadRequestError", async () => {
    vi.mocked(repository.insertLocation).mockRejectedValue(
      postgresError("23503"),
    );

    await expect(
      service.createLocation(db, {
        householdId: fridge.householdId,
        name: "Fridge",
        kind: "fridge",
      }),
    ).rejects.toThrow(BadRequestError);
  });
});

describe("renameOrRetypeLocation", () => {
  it("returns the updated location", async () => {
    const renamed = { ...fridge, name: "Big fridge" };
    vi.mocked(repository.updateLocation).mockResolvedValue(renamed);

    const result = await service.renameOrRetypeLocation(
      db,
      fridge.householdId,
      fridge.id,
      {
        name: "Big fridge",
      },
    );

    expect(result.name).toBe("Big fridge");
  });

  it("throws NotFoundError when nothing was updated", async () => {
    vi.mocked(repository.updateLocation).mockResolvedValue(undefined);

    await expect(
      service.renameOrRetypeLocation(db, fridge.householdId, fridge.id, {
        name: "x",
      }),
    ).rejects.toThrow(NotFoundError);
  });
});

describe("removeLocation", () => {
  it("finishes quietly when the location was deleted", async () => {
    vi.mocked(repository.deleteLocation).mockResolvedValue(true);

    await expect(
      service.removeLocation(db, fridge.householdId, fridge.id),
    ).resolves.toBeUndefined();
  });

  it("throws NotFoundError when nothing was deleted", async () => {
    vi.mocked(repository.deleteLocation).mockResolvedValue(false);

    await expect(
      service.removeLocation(db, fridge.householdId, fridge.id),
    ).rejects.toThrow(NotFoundError);
  });

  it("throws ConflictError when the location still has stock", async () => {
    vi.mocked(repository.deleteLocation).mockRejectedValue(
      postgresError("23001"),
    );

    await expect(
      service.removeLocation(db, fridge.householdId, fridge.id),
    ).rejects.toThrow(ConflictError);
  });

  it("lets unknown errors through untouched", async () => {
    const boom = new Error("Connection lost");
    vi.mocked(repository.deleteLocation).mockRejectedValue(boom);

    await expect(
      service.removeLocation(db, fridge.householdId, fridge.id),
    ).rejects.toBe(boom);
  });
});
