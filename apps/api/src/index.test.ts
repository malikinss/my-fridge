import { describe, expect, it } from "vitest";
import type { HealthResponse } from "@my-fridge/shared";
import app from "./index";

describe("GET /health", () => {
  it("says which environment answered", async () => {
    const res = await app.request(
      "/health",
      {},
      {
        APP_ENV: "staging",
        DATABASE_URL: "postgresql://unused",
      },
    );

    expect(res.status).toBe(200);
    const body: HealthResponse = await res.json();
    expect(body.environment).toBe("staging");
  });
});
