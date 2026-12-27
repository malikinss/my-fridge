import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ErrorResponse, HouseholdItem } from "@my-fridge/shared";
import app from "../index";
import { findMemberRole } from "../households/households.repository";
import { NotFoundError } from "../lib/errors";
import { testUser } from "../test/fake-auth";
import * as service from "./invites.service";

vi.mock("./invites.service");
vi.mock("../auth/auth", () => import("../test/fake-auth"));
vi.mock("../households/households.repository");

const env = { DATABASE_URL: "postgresql://user:pass@localhost/test" };
const householdId = "0664a89f-43db-4eaf-849f-b0f331835e65";
const home: HouseholdItem = {
  id: householdId,
  name: "My home",
  role: "member",
};

function post(path: string, body: unknown = {}) {
  return app.request(
    path,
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

describe("POST /households/:householdId/invites", () => {
  it("lets a member create an invite and answers 201", async () => {
    vi.mocked(findMemberRole).mockResolvedValue("owner");
    vi.mocked(service.createInvite).mockResolvedValue({
      token: "a-token",
      expiresAt: "2027-01-03T12:00:00.000Z",
    });

    const res = await post(`/households/${householdId}/invites`);

    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({
      invite: { token: "a-token", expiresAt: "2027-01-03T12:00:00.000Z" },
    });
    expect(service.createInvite).toHaveBeenCalledWith(
      expect.anything(),
      householdId,
      testUser.id,
    );
  });

  it("answers 404 to someone who is not a member", async () => {
    vi.mocked(findMemberRole).mockResolvedValue(undefined);

    const res = await post(`/households/${householdId}/invites`);

    expect(res.status).toBe(404);
    expect(service.createInvite).not.toHaveBeenCalled();
  });
});

describe("POST /invites/accept", () => {
  it("joins the household of the invite", async () => {
    vi.mocked(service.acceptInvite).mockResolvedValue(home);

    const res = await post("/invites/accept", { token: "a-token" });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ household: home });
    expect(service.acceptInvite).toHaveBeenCalledWith(
      expect.anything(),
      "a-token",
      testUser.id,
    );
  });

  it("does not need membership: a stranger can accept", async () => {
    vi.mocked(service.acceptInvite).mockResolvedValue(home);

    await post("/invites/accept", { token: "a-token" });

    expect(findMemberRole).not.toHaveBeenCalled();
  });

  it("answers 400 without a token", async () => {
    const res = await post("/invites/accept", {});

    expect(res.status).toBe(400);
    const body: ErrorResponse = await res.json();
    expect(body.error).toBe("Invalid request");
    expect(service.acceptInvite).not.toHaveBeenCalled();
  });

  it("answers 404 when the service finds no active invite", async () => {
    vi.mocked(service.acceptInvite).mockRejectedValue(
      new NotFoundError("Invite not found"),
    );

    const res = await post("/invites/accept", { token: "a-token" });

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Invite not found" });
  });
});
