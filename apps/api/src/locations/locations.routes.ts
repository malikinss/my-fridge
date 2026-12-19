import { Hono } from "hono";
import { z } from "zod";
import type { LocationResponse, LocationsResponse } from "@my-fridge/shared";
import type { AuthEnv } from "../auth/require-auth";
import { createDb } from "../db";
import { readJson, validationError } from "../lib/http";
import { locationKind } from "../schema";
import * as service from "./locations.service";

// Routes speak HTTP: read the request, validate it, call the service,
// turn the result into a response.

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

export const locationsRoutes = new Hono<AuthEnv>();

locationsRoutes.get("/", async (c) => {
  const db = createDb(c.env.DATABASE_URL);
  const body: LocationsResponse = {
    locations: await service.listLocations(db),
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
    location: await service.createLocation(db, parsed.data),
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
    location: await service.renameOrRetypeLocation(db, id.data, parsed.data),
  };
  return c.json(body);
});

locationsRoutes.delete("/:id", async (c) => {
  const id = idSchema.safeParse(c.req.param("id"));
  if (!id.success) {
    return validationError(c, id.error);
  }

  const db = createDb(c.env.DATABASE_URL);
  await service.removeLocation(db, id.data);
  return c.body(null, 204);
});
