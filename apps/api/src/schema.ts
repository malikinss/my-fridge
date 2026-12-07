import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const households = pgTable("households", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const locationKind = pgEnum("location_kind", [
  "fridge",
  "freezer",
  "pantry",
  "supplies",
]);

export const locations = pgTable("locations", {
  id: uuid("id").primaryKey().defaultRandom(),
  householdId: uuid("household_id")
    .notNull()
    .references(() => households.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  kind: locationKind("kind").notNull(),
});

export const categories = pgTable("categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  householdId: uuid("household_id")
    .notNull()
    .references(() => households.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
});

export const productUnit = pgEnum("product_unit", ["pcs", "g", "ml", "pack"]);

export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    defaultLocationId: uuid("default_location_id").references(
      () => locations.id,
      { onDelete: "set null" },
    ),
    name: text("name").notNull(),
    unit: productUnit("unit").notNull(),
    minQuantity: integer("min_quantity").notNull().default(0),
    trackExpiry: boolean("track_expiry").notNull().default(true),
    isHomemade: boolean("is_homemade").notNull().default(false),
  },
  (table) => [
    check("products_min_quantity_check", sql`${table.minQuantity} >= 0`),
  ],
);
