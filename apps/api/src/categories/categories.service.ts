import type { CategoryItem } from "@my-fridge/shared";
import type { Db } from "../db";
import { BadRequestError, NotFoundError } from "../lib/errors";
import { postgresErrorCode } from "../lib/postgres";
import * as repository from "./categories.repository";
import type { NewCategory } from "./categories.repository";

export async function listCategories(
  db: Db,
  householdId: string,
): Promise<CategoryItem[]> {
  return repository.findAllCategories(db, householdId);
}

export async function createCategory(
  db: Db,
  data: NewCategory,
): Promise<CategoryItem> {
  try {
    const category = await repository.insertCategory(db, data);
    if (!category) {
      throw new Error("Insert returned no rows");
    }
    return category;
  } catch (error) {
    if (postgresErrorCode(error) === "23503") {
      throw new BadRequestError("Household not found");
    }
    throw error;
  }
}

export async function renameCategory(
  db: Db,
  householdId: string,
  id: string,
  name: string,
): Promise<CategoryItem> {
  const category = await repository.updateCategory(db, householdId, id, name);
  if (!category) {
    throw new NotFoundError("Category not found");
  }
  return category;
}

export async function removeCategory(
  db: Db,
  householdId: string,
  id: string,
): Promise<void> {
  const category = await repository.deleteCategory(db, householdId, id);
  if (!category) {
    throw new NotFoundError("Category not found");
  }
}
