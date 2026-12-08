import { Hono } from "hono";
import { asc, sql } from "drizzle-orm";
import {
  APP_NAME,
  type HealthResponse,
  type LocationsResponse,
} from "@my-fridge/shared";
import { createDb } from "./db";
import { locations } from "./schema";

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

app.get("/locations", async (c) => {
  const db = createDb(c.env.DATABASE_URL);
  const rows = await db
    .select({
      id: locations.id,
      householdId: locations.householdId,
      name: locations.name,
      kind: locations.kind,
    })
    .from(locations)
    .orderBy(asc(locations.name));

  const body: LocationsResponse = { locations: rows };
  return c.json(body);
});

export default app;
