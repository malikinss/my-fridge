import { describe, expect, it } from "vitest";
import app from "../index";

// The real Better Auth, but no cookie: it answers "no session"
// without ever touching the database.
const env = {
  APP_ENV: "development",
  DATABASE_URL: "postgresql://unused",
  BETTER_AUTH_URL: "http://localhost:8787",
  BETTER_AUTH_SECRET: "test-secret-that-is-at-least-32-characters-long",
  GOOGLE_CLIENT_ID: "test.apps.googleusercontent.com",
  GOOGLE_CLIENT_SECRET: "test-secret",
};

const home = "/households/0664a89f-43db-4eaf-849f-b0f331835e65";

describe("requireAuth", () => {
  it.each([
    ["GET", "/households"],
    ["POST", "/households"],
    ["GET", `${home}/locations`],
    ["POST", `${home}/locations`],
    ["PATCH", `${home}/locations/f24475e2-f15b-44b8-93d9-9d228b47eaf2`],
    ["DELETE", `${home}/locations/f24475e2-f15b-44b8-93d9-9d228b47eaf2`],
    ["GET", `${home}/categories`],
    ["POST", `${home}/products`],
    ["GET", "/me"],
  ])("%s %s answers 401 without a session", async (method, path) => {
    const res = await app.request(path, { method }, env);

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Not signed in" });
  });

  it("keeps /health open", async () => {
    const res = await app.request("/health", {}, env);

    expect(res.status).toBe(200);
  });

  it("keeps sign-in open", async () => {
    const res = await app.request("/api/auth/get-session", {}, env);

    expect(res.status).toBe(200);
  });

  it("hides unknown paths behind 401 too", async () => {
    const res = await app.request("/admin", {}, env);

    expect(res.status).toBe(401);
  });
});
