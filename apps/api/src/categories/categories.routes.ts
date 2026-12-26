import { Hono } from "hono";
import { z } from "zod";
import type { CategoriesResponse, CategoryResponse } from "@my-fridge/shared";
import type { HouseholdEnv } from "../households/require-member";
import { createDb } from "../db";
import { readJson, validationError } from "../lib/http";
import * as service from "./categories.service";

const idSchema = z.uuid();

// The same body for create and rename. householdId comes from the URL.
const categorySchema = z.object({
  name: z.string().trim().min(1).max(50),
});

export const categoriesRoutes = new Hono<HouseholdEnv>();

categoriesRoutes.get("/", async (c) => {
  const db = createDb(c.env.DATABASE_URL);
  const body: CategoriesResponse = {
    categories: await service.listCategories(db, c.get("householdId")),
  };
  return c.json(body);
});

categoriesRoutes.post("/", async (c) => {
  const parsed = categorySchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return validationError(c, parsed.error);
  }

  const db = createDb(c.env.DATABASE_URL);
  const body: CategoryResponse = {
    category: await service.createCategory(db, {
      ...parsed.data,
      householdId: c.get("householdId"),
    }),
  };
  return c.json(body, 201);
});

categoriesRoutes.patch("/:id", async (c) => {
  const id = idSchema.safeParse(c.req.param("id"));
  if (!id.success) {
    return validationError(c, id.error);
  }
  const parsed = categorySchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return validationError(c, parsed.error);
  }

  const db = createDb(c.env.DATABASE_URL);
  const body: CategoryResponse = {
    category: await service.renameCategory(
      db,
      c.get("householdId"),
      id.data,
      parsed.data.name,
    ),
  };
  return c.json(body);
});

categoriesRoutes.delete("/:id", async (c) => {
  const id = idSchema.safeParse(c.req.param("id"));
  if (!id.success) {
    return validationError(c, id.error);
  }

  const db = createDb(c.env.DATABASE_URL);
  await service.removeCategory(db, c.get("householdId"), id.data);
  return c.body(null, 204);
});
