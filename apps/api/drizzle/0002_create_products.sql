CREATE TYPE "public"."product_unit" AS ENUM('pcs', 'g', 'ml', 'pack');--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL,
	"category_id" uuid,
	"default_location_id" uuid,
	"name" text NOT NULL,
	"unit" "product_unit" NOT NULL,
	"min_quantity" integer DEFAULT 0 NOT NULL,
	"track_expiry" boolean DEFAULT true NOT NULL,
	"is_homemade" boolean DEFAULT false NOT NULL,
	CONSTRAINT "products_min_quantity_check" CHECK ("products"."min_quantity" >= 0)
);
--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_default_location_id_locations_id_fk" FOREIGN KEY ("default_location_id") REFERENCES "public"."locations"("id") ON DELETE set null ON UPDATE no action;