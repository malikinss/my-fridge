import { beforeEach, describe, expect, it, vi } from "vitest";
import app from "../index";
import * as locations from "../locations/locations.service";
import { testUser } from "../test/fake-auth";
import { findMemberRole } from "./households.repository";

vi.mock("../auth/auth", () => import("../test/fake-auth"));
vi.mock("./households.repository");
vi.mock("../locations/locations.service");

const env = { DATABASE_URL: "postgresql://user:pass@localhost/test" };
const householdId = "0664a89f-43db-4eaf-849f-b0f331835e65";

beforeEach(() => {
  vi.resetAllMocks();
});

describe("requireMember", () => {
  it("lets a member in", async () => {
    vi.mocked(findMemberRole).mockResolvedValue("member");
    vi.mocked(locations.listLocations).mockResolvedValue([]);

    const res = await app.request(
      `/households/${householdId}/locations`,
      {},
      env,
    );

    expect(res.status).toBe(200);
    expect(findMemberRole).toHaveBeenCalledWith(
      expect.anything(),
      testUser.id,
      householdId,
    );
  });

  it("answers 404 to someone who is not a member", async () => {
    vi.mocked(findMemberRole).mockResolvedValue(undefined);

    const res = await app.request(
      `/households/${householdId}/locations`,
      {},
      env,
    );

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Household not found" });
    expect(locations.listLocations).not.toHaveBeenCalled();
  });

  it("answers 404 for a household id that is not a UUID", async () => {
    const res = await app.request("/households/abc/locations", {}, env);

    expect(res.status).toBe(404);
    expect(findMemberRole).not.toHaveBeenCalled();
  });
});
