import { and, asc, eq, gt } from "drizzle-orm";
import type { ProductItem, ProductUnit } from "@my-fridge/shared";
import type { Db } from "../db";
import { products, stockBatches } from "../schema";

const columns = {
  id: products.id,
  householdId: products.householdId,
  categoryId: products.categoryId,
  defaultLocationId: products.defaultLocationId,
  name: products.name,
  unit: products.unit,
  minQuantity: products.minQuantity,
  trackExpiry: products.trackExpiry,
  isHomemade: products.isHomemade,
};

// Fields left out (undefined) get the database default on insert
// and stay unchanged on update.
export type NewProduct = {
  householdId: string;
  name: string;
  unit: ProductUnit;
  categoryId?: string | null | undefined;
  defaultLocationId?: string | null | undefined;
  minQuantity?: number | undefined;
  trackExpiry?: boolean | undefined;
  isHomemade?: boolean | undefined;
};

export type ProductChanges = {
  name?: string | undefined;
  unit?: ProductUnit | undefined;
  categoryId?: string | null | undefined;
  defaultLocationId?: string | null | undefined;
  minQuantity?: number | undefined;
  trackExpiry?: boolean | undefined;
  isHomemade?: boolean | undefined;
};

function inHousehold(householdId: string, id: string) {
  return and(eq(products.householdId, householdId), eq(products.id, id));
}

export async function findAllProducts(
  db: Db,
  householdId: string,
): Promise<ProductItem[]> {
  return db
    .select(columns)
    .from(products)
    .where(eq(products.householdId, householdId))
    .orderBy(asc(products.name));
}

export async function insertProduct(
  db: Db,
  data: NewProduct,
): Promise<ProductItem | undefined> {
  const [row] = await db.insert(products).values(data).returning(columns);
  return row;
}

export async function updateProduct(
  db: Db,
  householdId: string,
  id: string,
  changes: ProductChanges,
): Promise<ProductItem | undefined> {
  const [row] = await db
    .update(products)
    .set(changes)
    .where(inHousehold(householdId, id))
    .returning(columns);
  return row;
}

export async function deleteProduct(
  db: Db,
  householdId: string,
  id: string,
): Promise<boolean> {
  const rows = await db
    .delete(products)
    .where(inHousehold(householdId, id))
    .returning({ id: products.id });
  return rows.length > 0;
}

// Batches that still hold something. Empty batches are just history.
export async function countStockedBatches(
  db: Db,
  householdId: string,
  productId: string,
): Promise<number> {
  return db.$count(
    stockBatches,
    and(
      eq(stockBatches.householdId, householdId),
      eq(stockBatches.productId, productId),
      gt(stockBatches.quantity, 0),
    ),
  );
}
