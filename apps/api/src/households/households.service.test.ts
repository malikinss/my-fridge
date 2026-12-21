import { beforeEach, describe, expect, it, vi } from "vitest";
import type { HouseholdItem } from "@my-fridge/shared";
import type { Db } from "../db";
import * as repository from "./households.repository";
import * as service from "./households.service";

vi.mock("./households.repository");

const db = {} as Db;
const userId = "test-user-id";

const home: HouseholdItem = {
  id: "0664a89f-43db-4eaf-849f-b0f331835e65",
  name: "My home",
  role: "owner",
};

beforeEach(() => {
  vi.resetAllMocks();
});

describe("listHouseholds", () => {
  it("asks only for the given user's households", async () => {
    vi.mocked(repository.findHouseholdsForUser).mockResolvedValue([home]);

    const result = await service.listHouseholds(db, userId);

    expect(result).toEqual([home]);
    expect(repository.findHouseholdsForUser).toHaveBeenCalledWith(db, userId);
  });
});

describe("createHousehold", () => {
  it("returns the new household with the owner role", async () => {
    vi.mocked(repository.insertHouseholdWithOwner).mockResolvedValue(home);

    const result = await service.createHousehold(db, userId, "My home");

    expect(result).toEqual(home);
    expect(repository.insertHouseholdWithOwner).toHaveBeenCalledWith(
      db,
      userId,
      "My home",
    );
  });

  it("throws when the database returns nothing", async () => {
    vi.mocked(repository.insertHouseholdWithOwner).mockResolvedValue(undefined);

    await expect(
      service.createHousehold(db, userId, "My home"),
    ).rejects.toThrow("Insert returned no rows");
  });
});
