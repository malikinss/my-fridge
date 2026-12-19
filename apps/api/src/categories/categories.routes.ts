import { Hono } from "hono";
import { z } from "zod";
import type { CategoriesResponse, CategoryResponse } from "@my-fridge/shared";
import type { AuthEnv } from "../auth/require-auth";
import { createDb } from "../db";
import { readJson, validationError } from "../lib/http";
import * as service from "./categories.service";

const idSchema = z.uuid();

const createCategorySchema = z.object({
  householdId: z.uuid(),
  name: z.string().trim().min(1).max(50),
});

const updateCategorySchema = createCategorySchema.pick({ name: true });

export const categoriesRoutes = new Hono<AuthEnv>();

categoriesRoutes.get("/", async (c) => {
  const db = createDb(c.env.DATABASE_URL);
  const body: CategoriesResponse = {
    categories: await service.listCategories(db),
  };
  return c.json(body);
});

categoriesRoutes.post("/", async (c) => {
  const parsed = createCategorySchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return validationError(c, parsed.error);
  }

  const db = createDb(c.env.DATABASE_URL);
  const body: CategoryResponse = {
    category: await service.createCategory(db, parsed.data),
  };
  return c.json(body, 201);
});

categoriesRoutes.patch("/:id", async (c) => {
  const id = idSchema.safeParse(c.req.param("id"));
  if (!id.success) {
    return validationError(c, id.error);
  }
  const parsed = updateCategorySchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return validationError(c, parsed.error);
  }

  const db = createDb(c.env.DATABASE_URL);
  const body: CategoryResponse = {
    category: await service.renameCategory(db, id.data, parsed.data.name),
  };
  return c.json(body);
});

categoriesRoutes.delete("/:id", async (c) => {
  const id = idSchema.safeParse(c.req.param("id"));
  if (!id.success) {
    return validationError(c, id.error);
  }

  const db = createDb(c.env.DATABASE_URL);
  await service.removeCategory(db, id.data);
  return c.body(null, 204);
});
