import { Hono } from "hono";
import { z } from "zod";
import type { HouseholdResponse, HouseholdsResponse } from "@my-fridge/shared";
import type { AuthEnv } from "../auth/require-auth";
import { createDb } from "../db";
import { readJson, validationError } from "../lib/http";
import * as service from "./households.service";

const createHouseholdSchema = z.object({
  name: z.string().trim().min(1).max(50),
});

export const householdsRoutes = new Hono<AuthEnv>();

householdsRoutes.get("/", async (c) => {
  const db = createDb(c.env.DATABASE_URL);
  const body: HouseholdsResponse = {
    households: await service.listHouseholds(db, c.get("user").id),
  };
  return c.json(body);
});

householdsRoutes.post("/", async (c) => {
  const parsed = createHouseholdSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return validationError(c, parsed.error);
  }

  const db = createDb(c.env.DATABASE_URL);
  const body: HouseholdResponse = {
    household: await service.createHousehold(
      db,
      c.get("user").id,
      parsed.data.name,
    ),
  };
  return c.json(body, 201);
});
