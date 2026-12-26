import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ProductItem } from "@my-fridge/shared";
import type { Db } from "../db";
import { BadRequestError, ConflictError, NotFoundError } from "../lib/errors";
import * as repository from "./products.repository";
import * as service from "./products.service";

vi.mock("./products.repository");

const db = {} as Db;

const milk: ProductItem = {
  id: "8a6e0804-2bd0-4672-b79a-d97027a4b5e1",
  householdId: "0664a89f-43db-4eaf-849f-b0f331835e65",
  categoryId: null,
  defaultLocationId: null,
  name: "Milk",
  unit: "pcs",
  minQuantity: 2,
  trackExpiry: true,
  isHomemade: false,
};

function postgresError(code: string) {
  return new Error("Query failed", { cause: { code } });
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("createProduct", () => {
  it("turns a missing category or location into BadRequestError", async () => {
    vi.mocked(repository.insertProduct).mockRejectedValue(
      postgresError("23503"),
    );

    await expect(
      service.createProduct(db, {
        householdId: milk.householdId,
        name: "Milk",
        unit: "pcs",
        categoryId: "00000000-0000-4000-8000-000000000000",
      }),
    ).rejects.toThrow(BadRequestError);
  });
});

describe("changeProduct", () => {
  it("throws NotFoundError when nothing was updated", async () => {
    vi.mocked(repository.updateProduct).mockResolvedValue(undefined);

    await expect(
      service.changeProduct(db, milk.householdId, milk.id, { minQuantity: 3 }),
    ).rejects.toThrow(NotFoundError);
  });
});

describe("removeProduct", () => {
  it("refuses to delete a product that still has stock", async () => {
    vi.mocked(repository.countStockedBatches).mockResolvedValue(1);

    await expect(
      service.removeProduct(db, milk.householdId, milk.id),
    ).rejects.toThrow(ConflictError);
    expect(repository.deleteProduct).not.toHaveBeenCalled();
  });

  it("deletes a product without stock", async () => {
    vi.mocked(repository.countStockedBatches).mockResolvedValue(0);
    vi.mocked(repository.deleteProduct).mockResolvedValue(true);

    await expect(
      service.removeProduct(db, milk.householdId, milk.id),
    ).resolves.toBeUndefined();
    expect(repository.deleteProduct).toHaveBeenCalledWith(
      db,
      milk.householdId,
      milk.id,
    );
  });

  it("throws NotFoundError when the product does not exist", async () => {
    vi.mocked(repository.countStockedBatches).mockResolvedValue(0);
    vi.mocked(repository.deleteProduct).mockResolvedValue(false);

    await expect(
      service.removeProduct(db, milk.householdId, milk.id),
    ).rejects.toThrow(NotFoundError);
  });
});
