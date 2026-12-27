import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth/schema";

export const households = pgTable("households", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const memberRole = pgEnum("member_role", ["owner", "member"]);

// Connects users and households: many-to-many.
// One row = "this user is in this household with this role".
export const memberships = pgTable(
  "memberships",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    role: memberRole("role").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.householdId] }),
    index("memberships_household_id_idx").on(table.householdId),
  ],
);

// An invitation to join a household. The link holds a random token;
// the table keeps only its SHA-256 hash, so a leaked table
// gives nobody a working link.
export const invites = pgTable(
  "invites",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    usedBy: text("used_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("invites_household_id_idx").on(table.householdId)],
);

export const locationKind = pgEnum("location_kind", [
  "fridge",
  "freezer",
  "pantry",
  "supplies",
]);

export const locations = pgTable(
  "locations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    kind: locationKind("kind").notNull(),
  },
  (table) => [index("locations_household_id_idx").on(table.householdId)],
);

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
  },
  (table) => [index("categories_household_id_idx").on(table.householdId)],
);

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
    index("products_household_id_idx").on(table.householdId),
    index("products_category_id_idx").on(table.categoryId),
    index("products_default_location_id_idx").on(table.defaultLocationId),
  ],
);

export const stockBatches = pgTable(
  "stock_batches",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    locationId: uuid("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "restrict" }),
    initialQuantity: integer("initial_quantity").notNull(),
    quantity: integer("quantity").notNull(),
    addedAt: timestamp("added_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    expiresOn: date("expires_on"),
    priceCents: integer("price_cents"),
  },
  (table) => [
    check(
      "stock_batches_initial_quantity_check",
      sql`${table.initialQuantity} > 0`,
    ),
    check("stock_batches_quantity_check", sql`${table.quantity} >= 0`),
    check("stock_batches_price_cents_check", sql`${table.priceCents} >= 0`),
    index("stock_batches_household_id_idx").on(table.householdId),
    index("stock_batches_product_id_idx").on(table.productId),
    index("stock_batches_location_id_idx").on(table.locationId),
  ],
);

export const movementType = pgEnum("movement_type", [
  "add",
  "consume",
  "discard",
  "move",
  "adjust",
]);

export const stockMovements = pgTable(
  "stock_movements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    batchId: uuid("batch_id")
      .notNull()
      .references(() => stockBatches.id, { onDelete: "cascade" }),
    type: movementType("type").notNull(),
    delta: integer("delta").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check("stock_movements_delta_check", sql`${table.delta} <> 0`),
    index("stock_movements_household_id_idx").on(table.householdId),
    index("stock_movements_batch_id_idx").on(table.batchId),
  ],
);

export const shoppingSource = pgEnum("shopping_source", ["manual", "auto"]);

export const shoppingItems = pgTable(
  "shopping_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => products.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    quantity: integer("quantity").notNull().default(1),
    source: shoppingSource("source").notNull().default("manual"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    boughtAt: timestamp("bought_at", { withTimezone: true }),
  },
  (table) => [
    check("shopping_items_quantity_check", sql`${table.quantity} > 0`),
    index("shopping_items_household_id_idx").on(table.householdId),
    index("shopping_items_product_id_idx").on(table.productId),
  ],
);
