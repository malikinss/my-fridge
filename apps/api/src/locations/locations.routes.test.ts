import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ErrorResponse, LocationItem } from "@my-fridge/shared";
import app from "../index";
import { findMemberRole } from "../households/households.repository";
import { NotFoundError } from "../lib/errors";
import * as service from "./locations.service";

// Replace the real service with fakes: we only test the HTTP part here.
vi.mock("./locations.service");

// Every request in this file is signed in. The 401 cases live in require-auth.test.ts.
vi.mock("../auth/auth", () => import("../test/fake-auth"));

// requireMember asks the repository for the role. Here the answer is
// always "owner". The 404 for strangers lives in require-member.test.ts.
vi.mock("../households/households.repository");

// The routes read DATABASE_URL, but the fake service never connects.
const env = { DATABASE_URL: "postgresql://user:pass@localhost/test" };

const fridge: LocationItem = {
  id: "f24475e2-f15b-44b8-93d9-9d228b47eaf2",
  householdId: "0664a89f-43db-4eaf-849f-b0f331835e65",
  name: "Fridge",
  kind: "fridge",
};

const base = `/households/${fridge.householdId}/locations`;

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
  vi.mocked(findMemberRole).mockResolvedValue("owner");
});

describe("GET /households/:householdId/locations", () => {
  it("returns the list from the service", async () => {
    vi.mocked(service.listLocations).mockResolvedValue([fridge]);

    const res = await app.request(base, {}, env);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ locations: [fridge] });
    expect(service.listLocations).toHaveBeenCalledWith(
      expect.anything(),
      fridge.householdId,
    );
  });
});

describe("POST /households/:householdId/locations", () => {
  it("creates a location in the household from the URL", async () => {
    vi.mocked(service.createLocation).mockResolvedValue(fridge);

    // A householdId in the body is ignored: Zod drops unknown fields.
    const res = await sendJson("POST", base, {
      householdId: "00000000-0000-4000-8000-000000000000",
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
    const res = await sendJson("POST", base, {
      name: "",
      kind: "garage",
    });

    expect(res.status).toBe(400);
    const body: ErrorResponse = await res.json();
    expect(body.issues?.map((issue) => issue.path)).toEqual(["name", "kind"]);
    expect(service.createLocation).not.toHaveBeenCalled();
  });
});

describe("PATCH /households/:householdId/locations/:id", () => {
  it("answers 400 for an id that is not a UUID", async () => {
    const res = await sendJson("PATCH", `${base}/abc`, { name: "x" });

    expect(res.status).toBe(400);
  });

  it("turns NotFoundError into 404", async () => {
    vi.mocked(service.renameOrRetypeLocation).mockRejectedValue(
      new NotFoundError("Location not found"),
    );

    const res = await sendJson("PATCH", `${base}/${fridge.id}`, {
      name: "x",
    });

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Location not found" });
  });
});

describe("DELETE /households/:householdId/locations/:id", () => {
  it("answers 204 with an empty body", async () => {
    vi.mocked(service.removeLocation).mockResolvedValue();

    const res = await app.request(
      `${base}/${fridge.id}`,
      { method: "DELETE" },
      env,
    );

    expect(res.status).toBe(204);
    expect(await res.text()).toBe("");
    expect(service.removeLocation).toHaveBeenCalledWith(
      expect.anything(),
      fridge.householdId,
      fridge.id,
    );
  });
});

describe("unknown errors and routes", () => {
  it("hides unknown errors behind 500", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(service.listLocations).mockRejectedValue(new Error("Boom"));

    const res = await app.request(base, {}, env);

    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "Internal server error" });
  });

  it("answers JSON 404 for an unknown path", async () => {
    const res = await app.request("/nothing", {}, env);

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Not found" });
  });
});
