import { describe, expect, it } from "vitest";
import { createInviteToken, hashInviteToken } from "./invite-token";

describe("createInviteToken", () => {
  it("makes a 43-character token that is safe in a link", () => {
    const token = createInviteToken();

    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it("makes a different token every time", () => {
    expect(createInviteToken()).not.toBe(createInviteToken());
  });
});

describe("hashInviteToken", () => {
  it("gives the known SHA-256 of a text", async () => {
    // Known answer from any SHA-256 tool: sha256("abc").
    expect(await hashInviteToken("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });

  it("gives the same hash for the same token", async () => {
    const token = createInviteToken();

    expect(await hashInviteToken(token)).toBe(await hashInviteToken(token));
  });
});
