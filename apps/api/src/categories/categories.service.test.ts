import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "../db";
import { BadRequestError, NotFoundError } from "../lib/errors";
import * as repository from "./categories.repository";
import * as service from "./categories.service";

vi.mock("./categories.repository");

const db = {} as Db;
const householdId = "0664a89f-43db-4eaf-849f-b0f331835e65";
const categoryId = "3b7c4f0e-9a1d-4e5f-8b2a-6c9d0e1f2a3b";

beforeEach(() => {
  vi.resetAllMocks();
});

describe("createCategory", () => {
  it("turns a missing household into BadRequestError", async () => {
    vi.mocked(repository.insertCategory).mockRejectedValue(
      new Error("Query failed", { cause: { code: "23503" } }),
    );

    await expect(
      service.createCategory(db, {
        householdId: "00000000-0000-4000-8000-000000000000",
        name: "Snacks",
      }),
    ).rejects.toThrow(BadRequestError);
  });
});

describe("renameCategory", () => {
  it("throws NotFoundError when nothing was updated", async () => {
    vi.mocked(repository.updateCategory).mockResolvedValue(undefined);

    await expect(
      service.renameCategory(db, householdId, categoryId, "Snacks"),
    ).rejects.toThrow(NotFoundError);
  });
});

describe("removeCategory", () => {
  it("throws NotFoundError when nothing was deleted", async () => {
    vi.mocked(repository.deleteCategory).mockResolvedValue(false);

    await expect(
      service.removeCategory(db, householdId, categoryId),
    ).rejects.toThrow(NotFoundError);
  });
});
