import { Hono } from "hono";
import { sql } from "drizzle-orm";
import { APP_NAME, type HealthResponse } from "@my-fridge/shared";
import { createDb } from "./db";

const app = new Hono<{ Bindings: CloudflareBindings }>();

app.get("/health", (c) => {
  const body: HealthResponse = { status: "ok", app: APP_NAME };
  return c.json(body);
});

app.get("/health/db", async (c) => {
  const db = createDb(c.env.DATABASE_URL);
  try {
    await db.execute(sql`select 1`);
    return c.json({ status: "ok", database: "connected" });
  } catch (error) {
    console.error("Database health check failed", error);
    return c.json({ status: "error", database: "unreachable" }, 503);
  }
});

export default app;
