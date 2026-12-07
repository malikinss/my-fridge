import { eq } from "drizzle-orm";
import { createDb } from "../src/db.ts";
import {
  categories,
  households,
  locations,
  products,
  shoppingItems,
  stockBatches,
  stockMovements,
} from "../src/schema.ts";

process.loadEnvFile(".dev.vars");

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is missing in apps/api/.dev.vars");
}

const db = createDb(databaseUrl);

const HOUSEHOLD_NAME = "My home";

type LocationKind = typeof locations.$inferInsert.kind;
type ProductUnit = typeof products.$inferInsert.unit;

type SeedProduct = {
  name: string;
  unit: ProductUnit;
  category: string;
  location: LocationKind;
  minQuantity?: number;
  trackExpiry?: boolean;
  isHomemade?: boolean;
  stock?: { quantity: number; expiresInDays?: number; priceCents?: number };
};

const categoryNames = ["Dairy", "Frozen", "Grains", "Vegetables", "Household"];

const seedProducts: SeedProduct[] = [
  {
    name: "Milk",
    unit: "pcs",
    category: "Dairy",
    location: "fridge",
    minQuantity: 2,
    stock: { quantity: 2, expiresInDays: 6, priceCents: 690 },
  },
  {
    name: "Cottage cheese",
    unit: "g",
    category: "Dairy",
    location: "fridge",
    stock: { quantity: 500, expiresInDays: 4, priceCents: 1290 },
  },
  {
    name: "Cheese pancakes",
    unit: "pcs",
    category: "Frozen",
    location: "freezer",
    isHomemade: true,
    stock: { quantity: 40, expiresInDays: 60 },
  },
  {
    name: "Rice",
    unit: "g",
    category: "Grains",
    location: "pantry",
    minQuantity: 500,
    trackExpiry: false,
    stock: { quantity: 1500, priceCents: 1190 },
  },
  {
    name: "Tomatoes",
    unit: "g",
    category: "Vegetables",
    location: "fridge",
    stock: { quantity: 800, expiresInDays: 5 },
  },
  {
    name: "Dish soap",
    unit: "pcs",
    category: "Household",
    location: "supplies",
    minQuantity: 1,
    trackExpiry: false,
  },
];

function first<T>(rows: T[]): T {
  const row = rows[0];
  if (row === undefined) {
    throw new Error("Insert returned no rows");
  }
  return row;
}

function daysFromToday(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

// 1. Remove the old seed household. CASCADE removes everything inside it.
await db.delete(households).where(eq(households.name, HOUSEHOLD_NAME));

// 2. Household.
const home = first(
  await db.insert(households).values({ name: HOUSEHOLD_NAME }).returning(),
);

// 3. Locations: one of each kind.
const locationRows = await db
  .insert(locations)
  .values([
    { householdId: home.id, name: "Fridge", kind: "fridge" },
    { householdId: home.id, name: "Freezer", kind: "freezer" },
    { householdId: home.id, name: "Pantry", kind: "pantry" },
    { householdId: home.id, name: "Supplies", kind: "supplies" },
  ])
  .returning();
const locationIdByKind = new Map(locationRows.map((l) => [l.kind, l.id]));

// 4. Categories.
const categoryRows = await db
  .insert(categories)
  .values(categoryNames.map((name) => ({ householdId: home.id, name })))
  .returning();
const categoryIdByName = new Map(categoryRows.map((c) => [c.name, c.id]));

// 5. Products, their batches and an "add" movement for every batch.
const productIdByName = new Map<string, string>();

for (const item of seedProducts) {
  const product = first(
    await db
      .insert(products)
      .values({
        householdId: home.id,
        categoryId: categoryIdByName.get(item.category) ?? null,
        defaultLocationId: locationIdByKind.get(item.location) ?? null,
        name: item.name,
        unit: item.unit,
        minQuantity: item.minQuantity ?? 0,
        trackExpiry: item.trackExpiry ?? true,
        isHomemade: item.isHomemade ?? false,
      })
      .returning(),
  );
  productIdByName.set(product.name, product.id);

  const stock = item.stock;
  const locationId = locationIdByKind.get(item.location);
  if (!stock || !locationId) {
    continue;
  }

  const batch = first(
    await db
      .insert(stockBatches)
      .values({
        householdId: home.id,
        productId: product.id,
        locationId,
        initialQuantity: stock.quantity,
        quantity: stock.quantity,
        expiresOn:
          stock.expiresInDays === undefined
            ? null
            : daysFromToday(stock.expiresInDays),
        priceCents: stock.priceCents ?? null,
      })
      .returning(),
  );

  await db.insert(stockMovements).values({
    householdId: home.id,
    batchId: batch.id,
    type: "add",
    delta: stock.quantity,
  });
}

// 6. Shopping list. "Dish soap" is linked to its product, as if the app added it.
await db.insert(shoppingItems).values([
  { householdId: home.id, title: "Bread" },
  { householdId: home.id, title: "Eggs", quantity: 10 },
  {
    householdId: home.id,
    productId: productIdByName.get("Dish soap") ?? null,
    title: "Dish soap",
    source: "auto",
  },
]);

console.log(
  `Seeded "${HOUSEHOLD_NAME}": ${seedProducts.length} products, ${locationRows.length} locations, ${categoryRows.length} categories.`,
);
