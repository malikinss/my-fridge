import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ErrorResponse } from "@my-fridge/shared";
import app from "../index";
import * as service from "./products.service";

vi.mock("./products.service");

// Every request in this file is signed in. The 401 cases live in require-auth.test.ts.
vi.mock("../auth/auth", () => import("../test/fake-auth"));

const env = { DATABASE_URL: "postgresql://user:pass@localhost/test" };
const householdId = "0664a89f-43db-4eaf-849f-b0f331835e65";

function sendJson(method: string, path: string, body: unknown) {
  return app.request(
    path,
    {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
    env,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("POST /products", () => {
  it("passes only the fields the client sent", async () => {
    vi.mocked(service.createProduct).mockResolvedValue({
      id: "8a6e0804-2bd0-4672-b79a-d97027a4b5e1",
      householdId,
      categoryId: null,
      defaultLocationId: null,
      name: "Chips",
      unit: "pack",
      minQuantity: 0,
      trackExpiry: true,
      isHomemade: false,
    });

    const res = await sendJson("POST", "/products", {
      householdId,
      name: "Chips",
      unit: "pack",
    });

    expect(res.status).toBe(201);
    expect(service.createProduct).toHaveBeenCalledWith(expect.anything(), {
      householdId,
      name: "Chips",
      unit: "pack",
    });
  });

  it("rejects a negative or fractional minQuantity", async () => {
    const res = await sendJson("POST", "/products", {
      householdId,
      name: "Chips",
      unit: "pack",
      minQuantity: -1.5,
    });

    expect(res.status).toBe(400);
    const body: ErrorResponse = await res.json();
    expect(body.issues?.[0]?.path).toBe("minQuantity");
    expect(service.createProduct).not.toHaveBeenCalled();
  });
});

describe("PATCH /products/:id", () => {
  it("accepts null to remove the category", async () => {
    const res = await sendJson(
      "PATCH",
      "/products/8a6e0804-2bd0-4672-b79a-d97027a4b5e1",
      { categoryId: null },
    );

    expect(res.status).toBe(200);
    expect(service.changeProduct).toHaveBeenCalledWith(
      expect.anything(),
      "8a6e0804-2bd0-4672-b79a-d97027a4b5e1",
      { categoryId: null },
    );
  });
});
