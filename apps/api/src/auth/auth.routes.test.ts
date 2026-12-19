import { describe, expect, it } from "vitest";
import app from "../index";

const env = {
  APP_ENV: "development",
  DATABASE_URL: "postgresql://unused",
  BETTER_AUTH_URL: "http://localhost:8787",
  BETTER_AUTH_SECRET: "test-secret-that-is-at-least-32-characters-long",
  GOOGLE_CLIENT_ID: "test.apps.googleusercontent.com",
  GOOGLE_CLIENT_SECRET: "test-secret",
};

describe("GET /me", () => {
  it("returns 401 without a session cookie", async () => {
    const res = await app.request("/me", {}, env);

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Not signed in" });
  });
});
