import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "../db";
import { findMemberRole } from "../households/households.repository";
import { hashInviteToken } from "./invite-token";
import * as repository from "./invites.repository";
import * as service from "./invites.service";

vi.mock("./invites.repository");
vi.mock("../households/households.repository");

const db = {} as Db;
const userId = "test-user-id";
const householdId = "0664a89f-43db-4eaf-849f-b0f331835e65";
const now = new Date("2026-12-27T12:00:00.000Z");
const activeInvite = {
  id: "5b0f3c2e-8d1a-4f6b-9c7e-2a4d6e8f0b1c",
  householdId,
  householdName: "My home",
};

beforeEach(() => {
  vi.resetAllMocks();
});

describe("createInvite", () => {
  it("stores only the hash and returns the token with its expiry", async () => {
    vi.mocked(repository.insertInvite).mockResolvedValue({
      expiresAt: new Date("2027-01-03T12:00:00.000Z"),
    });

    const invite = await service.createInvite(db, householdId, userId, now);

    expect(invite.expiresAt).toBe("2027-01-03T12:00:00.000Z");
    expect(repository.insertInvite).toHaveBeenCalledWith(db, {
      householdId,
      tokenHash: await hashInviteToken(invite.token),
      createdBy: userId,
      expiresAt: new Date("2027-01-03T12:00:00.000Z"),
    });
  });

  it("never sends the token itself to the database", async () => {
    vi.mocked(repository.insertInvite).mockResolvedValue({
      expiresAt: new Date("2027-01-03T12:00:00.000Z"),
    });

    const invite = await service.createInvite(db, householdId, userId, now);

    const saved = vi.mocked(repository.insertInvite).mock.calls[0]?.[1];
    expect(Object.values(saved ?? {})).not.toContain(invite.token);
  });
});

describe("acceptInvite", () => {
  it("adds the user as a member and uses up the invite", async () => {
    vi.mocked(repository.findActiveInvite).mockResolvedValue(activeInvite);
    vi.mocked(findMemberRole).mockResolvedValue(undefined);
    vi.mocked(repository.markInviteUsed).mockResolvedValue(true);

    const household = await service.acceptInvite(db, "a-token", userId, now);

    expect(household).toEqual({
      id: householdId,
      name: "My home",
      role: "member",
    });
    expect(repository.findActiveInvite).toHaveBeenCalledWith(
      db,
      await hashInviteToken("a-token"),
      now,
    );
    expect(repository.markInviteUsed).toHaveBeenCalledWith(
      db,
      activeInvite.id,
      userId,
      now,
    );
    expect(repository.insertMember).toHaveBeenCalledWith(
      db,
      userId,
      householdId,
    );
  });

  it("answers 404 for an unknown, used or expired token", async () => {
    vi.mocked(repository.findActiveInvite).mockResolvedValue(undefined);

    await expect(
      service.acceptInvite(db, "a-token", userId, now),
    ).rejects.toThrow("Invite not found");
    expect(repository.insertMember).not.toHaveBeenCalled();
  });

  it("answers 404 when someone else used the invite a moment earlier", async () => {
    vi.mocked(repository.findActiveInvite).mockResolvedValue(activeInvite);
    vi.mocked(findMemberRole).mockResolvedValue(undefined);
    vi.mocked(repository.markInviteUsed).mockResolvedValue(false);

    await expect(
      service.acceptInvite(db, "a-token", userId, now),
    ).rejects.toThrow("Invite not found");
    expect(repository.insertMember).not.toHaveBeenCalled();
  });

  it("keeps the invite when the user is already a member", async () => {
    vi.mocked(repository.findActiveInvite).mockResolvedValue(activeInvite);
    vi.mocked(findMemberRole).mockResolvedValue("owner");

    const household = await service.acceptInvite(db, "a-token", userId, now);

    expect(household.role).toBe("owner");
    expect(repository.markInviteUsed).not.toHaveBeenCalled();
    expect(repository.insertMember).not.toHaveBeenCalled();
  });
});
