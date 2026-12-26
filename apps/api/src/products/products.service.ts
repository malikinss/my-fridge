import type { ProductItem } from "@my-fridge/shared";
import type { Db } from "../db";
import { BadRequestError, ConflictError, NotFoundError } from "../lib/errors";
import { postgresErrorCode } from "../lib/postgres";
import * as repository from "./products.repository";
import type { NewProduct, ProductChanges } from "./products.repository";

const missingReference = "Household, category or location not found";

export function listProducts(
  db: Db,
  householdId: string,
): Promise<ProductItem[]> {
  return repository.findAllProducts(db, householdId);
}

export async function createProduct(
  db: Db,
  data: NewProduct,
): Promise<ProductItem> {
  try {
    const product = await repository.insertProduct(db, data);
    if (!product) {
      throw new Error("Insert returned no rows");
    }
    return product;
  } catch (error) {
    if (postgresErrorCode(error) === "23503") {
      throw new BadRequestError(missingReference);
    }
    throw error;
  }
}

export async function changeProduct(
  db: Db,
  householdId: string,
  id: string,
  changes: ProductChanges,
): Promise<ProductItem> {
  let product: ProductItem | undefined;
  try {
    product = await repository.updateProduct(db, householdId, id, changes);
  } catch (error) {
    if (postgresErrorCode(error) === "23503") {
      throw new BadRequestError(missingReference);
    }
    throw error;
  }
  if (!product) {
    throw new NotFoundError("Product not found");
  }
  return product;
}

// The database would delete the product's batches together with it
// (ON DELETE CASCADE). That would silently lose real food,
// so the service refuses while anything is still in stock.
export async function removeProduct(
  db: Db,
  householdId: string,
  id: string,
): Promise<void> {
  const stocked = await repository.countStockedBatches(db, householdId, id);
  if (stocked > 0) {
    throw new ConflictError(
      "Product still has stock. Use it up or discard it first",
    );
  }
  const deleted = await repository.deleteProduct(db, householdId, id);
  if (!deleted) {
    throw new NotFoundError("Product not found");
  }
}
