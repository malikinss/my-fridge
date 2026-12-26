import { Hono } from "hono";
import { z } from "zod";
import type { ProductResponse, ProductsResponse } from "@my-fridge/shared";
import type { HouseholdEnv } from "../households/require-member";
import { createDb } from "../db";
import { readJson, validationError } from "../lib/http";
import { productUnit } from "../schema";
import * as service from "./products.service";

const idSchema = z.uuid();

// No householdId here: it comes from the URL, checked by requireMember.
const createProductSchema = z.object({
  name: z.string().trim().min(1).max(100),
  unit: z.enum(productUnit.enumValues),
  categoryId: z.uuid().nullable().optional(),
  defaultLocationId: z.uuid().nullable().optional(),
  minQuantity: z.int().min(0).optional(),
  trackExpiry: z.boolean().optional(),
  isHomemade: z.boolean().optional(),
});

const updateProductSchema = createProductSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Send at least one field to change",
  });

export const productsRoutes = new Hono<HouseholdEnv>();

productsRoutes.get("/", async (c) => {
  const db = createDb(c.env.DATABASE_URL);
  const body: ProductsResponse = {
    products: await service.listProducts(db, c.get("householdId")),
  };
  return c.json(body);
});

productsRoutes.post("/", async (c) => {
  const parsed = createProductSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return validationError(c, parsed.error);
  }

  const db = createDb(c.env.DATABASE_URL);
  const body: ProductResponse = {
    product: await service.createProduct(db, {
      ...parsed.data,
      householdId: c.get("householdId"),
    }),
  };
  return c.json(body, 201);
});

productsRoutes.patch("/:id", async (c) => {
  const id = idSchema.safeParse(c.req.param("id"));
  if (!id.success) {
    return validationError(c, id.error);
  }
  const parsed = updateProductSchema.safeParse(await readJson(c));
  if (!parsed.success) {
    return validationError(c, parsed.error);
  }

  const db = createDb(c.env.DATABASE_URL);
  const body: ProductResponse = {
    product: await service.changeProduct(
      db,
      c.get("householdId"),
      id.data,
      parsed.data,
    ),
  };
  return c.json(body);
});

productsRoutes.delete("/:id", async (c) => {
  const id = idSchema.safeParse(c.req.param("id"));
  if (!id.success) {
    return validationError(c, id.error);
  }

  const db = createDb(c.env.DATABASE_URL);
  await service.removeProduct(db, c.get("householdId"), id.data);
  return c.body(null, 204);
});
