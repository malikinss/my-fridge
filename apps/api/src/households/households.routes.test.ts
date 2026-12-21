import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ErrorResponse, HouseholdItem } from "@my-fridge/shared";
import app from "../index";
import { testUser } from "../test/fake-auth";
import * as service from "./households.service";

vi.mock("./households.service");
vi.mock("../auth/auth", () => import("../test/fake-auth"));

const env = { DATABASE_URL: "postgresql://user:pass@localhost/test" };

const home: HouseholdItem = {
  id: "0664a89f-43db-4eaf-849f-b0f331835e65",
  name: "My home",
  role: "owner",
};

function postHousehold(body: unknown) {
  return app.request(
    "/households",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
    env,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("GET /households", () => {
  it("returns the signed-in user's households", async () => {
    vi.mocked(service.listHouseholds).mockResolvedValue([home]);

    const res = await app.request("/households", {}, env);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ households: [home] });
    expect(service.listHouseholds).toHaveBeenCalledWith(
      expect.anything(),
      testUser.id,
    );
  });
});

describe("POST /households", () => {
  it("creates a household for the signed-in user and answers 201", async () => {
    vi.mocked(service.createHousehold).mockResolvedValue(home);

    const res = await postHousehold({ name: "  My home " });

    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ household: home });
    expect(service.createHousehold).toHaveBeenCalledWith(
      expect.anything(),
      testUser.id,
      "My home",
    );
  });

  it("answers 400 when the name is empty", async () => {
    const res = await postHousehold({ name: "   " });

    expect(res.status).toBe(400);
    const body: ErrorResponse = await res.json();
    expect(body.error).toBe("Invalid request");
    expect(service.createHousehold).not.toHaveBeenCalled();
  });
});
