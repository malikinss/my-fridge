import { Hono } from "hono";
import { sql } from "drizzle-orm";
import { APP_NAME, type HealthResponse } from "@my-fridge/shared";
import { createDb } from "./db";
import { AppError } from "./lib/errors";
import { errorResponse } from "./lib/http";
import { locationsRoutes } from "./locations/locations.routes";
import { productsRoutes } from "./products/products.routes";
import { categoriesRoutes } from "./categories/categories.routes";
import { authRoutes } from "./auth/auth.routes";
import { householdsRoutes } from "./households/households.routes";
import { requireAuth, type AuthEnv } from "./auth/require-auth";
import { requireMember, type HouseholdEnv } from "./households/require-member";
import {
  householdInvitesRoutes,
  invitesRoutes,
} from "./invites/invites.routes";

const app = new Hono<{ Bindings: CloudflareBindings }>();

app.get("/health", (c) => {
  const body: HealthResponse = {
    status: "ok",
    app: APP_NAME,
    environment: c.env.APP_ENV,
  };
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

app.route("/", authRoutes);

// Everything inside one household: requireMember lets in only its members.
const householdScopedRoutes = new Hono<HouseholdEnv>()
  .use(requireMember)
  .route("/locations", locationsRoutes)
  .route("/categories", categoriesRoutes)
  .route("/products", productsRoutes)
  .route("/invites", householdInvitesRoutes);

// Everything below needs a signed-in user. A new router added here
// is closed from the start, so nobody can forget to protect it.
const protectedRoutes = new Hono<AuthEnv>()
  .use(requireAuth)
  .route("/households", householdsRoutes)
  .route("/households/:householdId", householdScopedRoutes)
  .route("/invites", invitesRoutes);

app.route("/", protectedRoutes);

app.notFound((c) => errorResponse(c, 404, "Not found"));

app.onError((error, c) => {
  if (error instanceof AppError) {
    return errorResponse(c, error.status, error.message);
  }
  console.error("Unhandled error", error);
  return errorResponse(c, 500, "Internal server error");
});

export default app;
