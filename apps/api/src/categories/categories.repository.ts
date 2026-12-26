import { and, asc, eq } from "drizzle-orm";
import type { CategoryItem } from "@my-fridge/shared";
import type { Db } from "../db";
import { categories } from "../schema";

// The repository is the only place that talks to the categories table.
// Every query is limited to one household.

const columns = {
  id: categories.id,
  householdId: categories.householdId,
  name: categories.name,
};

export type NewCategory = Omit<CategoryItem, "id">;

function inHousehold(householdId: string, id: string) {
  return and(eq(categories.householdId, householdId), eq(categories.id, id));
}

export async function findAllCategories(
  db: Db,
  householdId: string,
): Promise<CategoryItem[]> {
  return db
    .select(columns)
    .from(categories)
    .where(eq(categories.householdId, householdId))
    .orderBy(asc(categories.name));
}

export async function insertCategory(
  db: Db,
  data: NewCategory,
): Promise<CategoryItem | undefined> {
  const [row] = await db.insert(categories).values(data).returning(columns);
  return row;
}

export async function updateCategory(
  db: Db,
  householdId: string,
  id: string,
  name: string,
): Promise<CategoryItem | undefined> {
  const [row] = await db
    .update(categories)
    .set({ name })
    .where(inHousehold(householdId, id))
    .returning(columns);
  return row;
}

export async function deleteCategory(
  db: Db,
  householdId: string,
  id: string,
): Promise<boolean> {
  const rows = await db
    .delete(categories)
    .where(inHousehold(householdId, id))
    .returning({ id: categories.id });
  return rows.length > 0;
}
