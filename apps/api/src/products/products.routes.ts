import { Hono } from "hono";
import { z } from "zod";
import type { ProductResponse, ProductsResponse } from "@my-fridge/shared";
import type { AuthEnv } from "../auth/require-auth";
import { createDb } from "../db";
import { readJson, validationError } from "../lib/http";
import { productUnit } from "../schema";
import * as service from "./products.service";

const idSchema = z.uuid();

const createProductSchema = z.object({
  householdId: z.uuid(),
  name: z.string().trim().min(1).max(100),
  unit: z.enum(productUnit.enumValues),
  categoryId: z.uuid().nullable().optional(),
  defaultLocationId: z.uuid().nullable().optional(),
  minQuantity: z.int().min(0).optional(),
  trackExpiry: z.boolean().optional(),
  isHomemade: z.boolean().optional(),
});

const updateProductSchema = createProductSchema
  .omit({ householdId: true })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Send at least one field to change",
  });

export const productsRoutes = new Hono<AuthEnv>();

productsRoutes.get("/", async (c) => {
  const db = createDb(c.env.DATABASE_URL);
  const body: ProductsResponse = {
    products: await service.listProducts(db),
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
    product: await service.createProduct(db, parsed.data),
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
    product: await service.changeProduct(db, id.data, parsed.data),
  };
  return c.json(body);
});

productsRoutes.delete("/:id", async (c) => {
  const id = idSchema.safeParse(c.req.param("id"));
  if (!id.success) {
    return validationError(c, id.error);
  }

  const db = createDb(c.env.DATABASE_URL);
  await service.removeProduct(db, id.data);
  return c.body(null, 204);
});
