import { asc, eq } from "drizzle-orm";
import type { CategoryItem } from "@my-fridge/shared";
import type { Db } from "../db";
import { categories } from "../schema";

// The repository is the only place that talks to the categories table.

const columns = {
  id: categories.id,
  householdId: categories.householdId,
  name: categories.name,
};

export type NewCategory = Omit<CategoryItem, "id">;

export async function findAllCategories(db: Db): Promise<CategoryItem[]> {
  return db.select(columns).from(categories).orderBy(asc(categories.name));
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
  id: string,
  name: string,
): Promise<CategoryItem | undefined> {
  const [row] = await db
    .update(categories)
    .set({ name })
    .where(eq(categories.id, id))
    .returning(columns);
  return row;
}

export async function deleteCategory(db: Db, id: string): Promise<boolean> {
  const rows = await db
    .delete(categories)
    .where(eq(categories.id, id))
    .returning({ id: categories.id });
  return rows.length > 0;
}
