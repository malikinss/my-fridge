import { createMiddleware } from "hono/factory";
import { z } from "zod";
import type { HouseholdRole } from "@my-fridge/shared";
import type { AuthEnv } from "../auth/require-auth";
import { createDb } from "../db";
import { errorResponse } from "../lib/http";
import { findMemberRole } from "./households.repository";

export type HouseholdEnv = {
  Bindings: CloudflareBindings;
  Variables: AuthEnv["Variables"] & {
    householdId: string;
    role: HouseholdRole;
  };
};

// Runs after requireAuth, for every path under /households/:householdId.
// Lets the request through only if the signed-in user is a member.
// A stranger gets the same 404 as for a household that does not exist,
// so they cannot even learn that it exists.
export const requireMember = createMiddleware<HouseholdEnv>(async (c, next) => {
  const householdId = z.uuid().safeParse(c.req.param("householdId"));
  if (!householdId.success) {
    return errorResponse(c, 404, "Household not found");
  }

  const db = createDb(c.env.DATABASE_URL);
  const role = await findMemberRole(db, c.get("user").id, householdId.data);
  if (!role) {
    return errorResponse(c, 404, "Household not found");
  }

  c.set("householdId", householdId.data);
  c.set("role", role);
  await next();
});
