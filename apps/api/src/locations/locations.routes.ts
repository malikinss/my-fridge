import { Hono } from "hono";
import { z } from "zod";
import type { LocationResponse, LocationsResponse } from "@my-fridge/shared";
import type { HouseholdEnv } from "../households/require-member";
import { createDb } from "../db";
import { readJson, validationError } from "../lib/http";
import { locationKind } from "../schema";
import * as service from "./locations.service";

// Routes speak HTTP: read the request, validate it, call the service,
// turn the result into a response.

const idSchema = z.uuid();

// No householdId here: it comes from the URL, checked by requireMember.
const createLocationSchema = z.object({
  name: z.string().trim().min(1).max(50),
  kind: z.enum(locationKind.enumValues),
});

const updateLocationSchema = createLocationSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Send at least one field: name or kind",
  });

export const locationsRoutes = new Hono<HouseholdEnv>();

locationsRoutes.get("/", async (c) => {
  const db = createDb(c.env.DATABASE_URL);
  const body: LocationsResponse = {
    locations: await service.listLocations(db, c.get("householdId")),
  };
  return c.json(body);
});

locationsRoutes.post("/", async (c) => {
  const parsed = createLocationSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return validationError(c, parsed.error);
  }

  const db = createDb(c.env.DATABASE_URL);
  const body: LocationResponse = {
    location: await service.createLocation(db, {
      ...parsed.data,
      householdId: c.get("householdId"),
    }),
  };
  return c.json(body, 201);
});

locationsRoutes.patch("/:id", async (c) => {
  const id = idSchema.safeParse(c.req.param("id"));
  if (!id.success) {
    return validationError(c, id.error);
  }
  const parsed = updateLocationSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return validationError(c, parsed.error);
  }

  const db = createDb(c.env.DATABASE_URL);
  const body: LocationResponse = {
    location: await service.renameOrRetypeLocation(
      db,
      c.get("householdId"),
      id.data,
      parsed.data,
    ),
  };
  return c.json(body);
});

locationsRoutes.delete("/:id", async (c) => {
  const id = idSchema.safeParse(c.req.param("id"));
  if (!id.success) {
    return validationError(c, id.error);
  }

  const db = createDb(c.env.DATABASE_URL);
  await service.removeLocation(db, c.get("householdId"), id.data);
  return c.body(null, 204);
});
