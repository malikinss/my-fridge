import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ErrorResponse, LocationItem } from "@my-fridge/shared";
import app from "../index";
import { NotFoundError } from "../lib/errors";
import * as service from "./locations.service";

// Replace the real service with fakes: we only test the HTTP part here.
vi.mock("./locations.service");

// Every request in this file is signed in. The 401 cases live in require-auth.test.ts.
vi.mock("../auth/auth", () => import("../test/fake-auth"));

// The routes read DATABASE_URL, but the fake service never connects.
const env = { DATABASE_URL: "postgresql://user:pass@localhost/test" };

const fridge: LocationItem = {
  id: "f24475e2-f15b-44b8-93d9-9d228b47eaf2",
  householdId: "0664a89f-43db-4eaf-849f-b0f331835e65",
  name: "Fridge",
  kind: "fridge",
};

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

describe("GET /locations", () => {
  it("returns the list from the service", async () => {
    vi.mocked(service.listLocations).mockResolvedValue([fridge]);

    const res = await app.request("/locations", {}, env);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ locations: [fridge] });
  });
});

describe("POST /locations", () => {
  it("creates a location and answers 201", async () => {
    vi.mocked(service.createLocation).mockResolvedValue(fridge);

    const res = await sendJson("POST", "/locations", {
      householdId: fridge.householdId,
      name: "  Fridge ",
      kind: "fridge",
    });

    expect(res.status).toBe(201);
    // Zod trimmed the name before it reached the service.
    expect(service.createLocation).toHaveBeenCalledWith(expect.anything(), {
      householdId: fridge.householdId,
      name: "Fridge",
      kind: "fridge",
    });
  });

  it("answers 400 and never calls the service for bad input", async () => {
    const res = await sendJson("POST", "/locations", {
      householdId: fridge.householdId,
      name: "",
      kind: "garage",
    });

    expect(res.status).toBe(400);
    const body: ErrorResponse = await res.json();
    expect(body.issues?.map((issue) => issue.path)).toEqual(["name", "kind"]);
    expect(service.createLocation).not.toHaveBeenCalled();
  });
});

describe("PATCH /locations/:id", () => {
  it("answers 400 for an id that is not a UUID", async () => {
    const res = await sendJson("PATCH", "/locations/abc", { name: "x" });

    expect(res.status).toBe(400);
  });

  it("turns NotFoundError into 404", async () => {
    vi.mocked(service.renameOrRetypeLocation).mockRejectedValue(
      new NotFoundError("Location not found"),
    );

    const res = await sendJson("PATCH", `/locations/${fridge.id}`, {
      name: "x",
    });

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Location not found" });
  });
});

describe("DELETE /locations/:id", () => {
  it("answers 204 with an empty body", async () => {
    vi.mocked(service.removeLocation).mockResolvedValue();

    const res = await app.request(
      `/locations/${fridge.id}`,
      { method: "DELETE" },
      env,
    );

    expect(res.status).toBe(204);
    expect(await res.text()).toBe("");
  });
});

describe("unknown errors and routes", () => {
  it("hides unknown errors behind 500", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(service.listLocations).mockRejectedValue(new Error("Boom"));

    const res = await app.request("/locations", {}, env);

    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "Internal server error" });
  });

  it("answers JSON 404 for an unknown path", async () => {
    const res = await app.request("/nothing", {}, env);

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Not found" });
  });
});
