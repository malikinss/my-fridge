import { Hono, type Context } from "hono";
import { asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import {
  APP_NAME,
  type ErrorResponse,
  type HealthResponse,
  type LocationResponse,
  type LocationsResponse,
} from "@my-fridge/shared";
import { createDb } from "./db";
import { locationKind, locations } from "./schema";

const app = new Hono<{ Bindings: CloudflareBindings }>();

// ---------- Validation rules ----------

const idSchema = z.uuid();

const createLocationSchema = z.object({
  householdId: z.uuid(),
  name: z.string().trim().min(1).max(50),
  kind: z.enum(locationKind.enumValues),
});

const updateLocationSchema = createLocationSchema
  .pick({ name: true, kind: true })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Send at least one field: name or kind",
  });

// ---------- Helpers ----------

const locationColumns = {
  id: locations.id,
  householdId: locations.householdId,
  name: locations.name,
  kind: locations.kind,
};

function validationError(c: Context, error: z.ZodError) {
  const body: ErrorResponse = {
    error: "Invalid request",
    issues: error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    })),
  };
  return c.json(body, 400);
}

function errorResponse(
  c: Context,
  status: 400 | 404 | 409 | 500,
  message: string,
) {
  const body: ErrorResponse = { error: message };
  return c.json(body, status);
}

async function readJson(c: Context): Promise<unknown> {
  try {
    return await c.req.json();
  } catch {
    return undefined;
  }
}

// Postgres puts an error code on every failed query, for example
// 23503 for a broken foreign key.
function postgresErrorCode(error: unknown): string | undefined {
  const cause = error instanceof Error ? error.cause : undefined;
  if (
    typeof cause === "object" &&
    cause !== null &&
    "code" in cause &&
    typeof cause.code === "string"
  ) {
    return cause.code;
  }
  return undefined;
}

// ---------- Routes ----------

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
    .select(locationColumns)
    .from(locations)
    .orderBy(asc(locations.name));

  const body: LocationsResponse = { locations: rows };
  return c.json(body);
});

app.post("/locations", async (c) => {
  const parsed = createLocationSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return validationError(c, parsed.error);
  }

  const db = createDb(c.env.DATABASE_URL);
  try {
    const [location] = await db
      .insert(locations)
      .values(parsed.data)
      .returning(locationColumns);
    if (!location) {
      throw new Error("Insert returned no rows");
    }
    const body: LocationResponse = { location };
    return c.json(body, 201);
  } catch (error) {
    if (postgresErrorCode(error) === "23503") {
      return errorResponse(c, 400, "Household not found");
    }
    throw error;
  }
});

app.patch("/locations/:id", async (c) => {
  const id = idSchema.safeParse(c.req.param("id"));
  if (!id.success) {
    return validationError(c, id.error);
  }
  const parsed = updateLocationSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return validationError(c, parsed.error);
  }

  const db = createDb(c.env.DATABASE_URL);
  const [location] = await db
    .update(locations)
    .set(parsed.data)
    .where(eq(locations.id, id.data))
    .returning(locationColumns);
  if (!location) {
    return errorResponse(c, 404, "Location not found");
  }

  const body: LocationResponse = { location };
  return c.json(body);
});

app.delete("/locations/:id", async (c) => {
  const id = idSchema.safeParse(c.req.param("id"));
  if (!id.success) {
    return validationError(c, id.error);
  }

  const db = createDb(c.env.DATABASE_URL);
  try {
    const deleted = await db
      .delete(locations)
      .where(eq(locations.id, id.data))
      .returning({ id: locations.id });
    if (deleted.length === 0) {
      return errorResponse(c, 404, "Location not found");
    }
    return c.body(null, 204);
  } catch (error) {
    const code = postgresErrorCode(error);
    if (code === "23001" || code === "23503") {
      return errorResponse(
        c,
        409,
        "Location still has stock. Move or remove it first",
      );
    }
    throw error;
  }
});

// ---------- Errors for everything else ----------

app.notFound((c) => errorResponse(c, 404, "Not found"));

app.onError((error, c) => {
  console.error("Unhandled error", error);
  return errorResponse(c, 500, "Internal server error");
});

export default app;
