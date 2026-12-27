import { Hono } from "hono";
import { z } from "zod";
import type { HouseholdResponse, InviteResponse } from "@my-fridge/shared";
import type { AuthEnv } from "../auth/require-auth";
import { createDb } from "../db";
import type { HouseholdEnv } from "../households/require-member";
import { readJson, validationError } from "../lib/http";
import * as service from "./invites.service";

// POST /households/:householdId/invites
// Lives under requireMember: only a member can invite into a household.
export const householdInvitesRoutes = new Hono<HouseholdEnv>();

householdInvitesRoutes.post("/", async (c) => {
  const db = createDb(c.env.DATABASE_URL);
  const body: InviteResponse = {
    invite: await service.createInvite(
      db,
      c.get("householdId"),
      c.get("user").id,
    ),
  };
  return c.json(body, 201);
});

// POST /invites/accept
// Not under requireMember: the person is not a member yet,
// that is the whole point. requireAuth still applies.
const acceptInviteSchema = z.object({
  token: z.string().min(1).max(100),
});

export const invitesRoutes = new Hono<AuthEnv>();

invitesRoutes.post("/accept", async (c) => {
  const parsed = acceptInviteSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return validationError(c, parsed.error);
  }

  const db = createDb(c.env.DATABASE_URL);
  const body: HouseholdResponse = {
    household: await service.acceptInvite(
      db,
      parsed.data.token,
      c.get("user").id,
    ),
  };
  return c.json(body);
});
