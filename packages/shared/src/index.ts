export const APP_NAME = "My Fridge";

export type AppEnv = "development" | "staging" | "production";

export type HealthResponse = {
  status: "ok";
  app: string;
  environment: AppEnv;
};

export type LocationKind = "fridge" | "freezer" | "pantry" | "supplies";

export type LocationItem = {
  id: string;
  householdId: string;
  name: string;
  kind: LocationKind;
};

export type LocationsResponse = {
  locations: LocationItem[];
};

export type LocationResponse = {
  location: LocationItem;
};

export type ErrorResponse = {
  error: string;
  issues?: { path: string; message: string }[];
};

export type CategoryItem = {
  id: string;
  householdId: string;
  name: string;
};

export type CategoriesResponse = {
  categories: CategoryItem[];
};

export type CategoryResponse = {
  category: CategoryItem;
};

export type ProductUnit = "pcs" | "g" | "ml" | "pack";

export type ProductItem = {
  id: string;
  householdId: string;
  categoryId: string | null;
  defaultLocationId: string | null;
  name: string;
  unit: ProductUnit;
  minQuantity: number;
  trackExpiry: boolean;
  isHomemade: boolean;
};

export type ProductsResponse = {
  products: ProductItem[];
};

export type ProductResponse = {
  product: ProductItem;
};

export type HouseholdRole = "owner" | "member";

export type HouseholdItem = {
  id: string;
  name: string;
  role: HouseholdRole;
};

export type HouseholdsResponse = {
  households: HouseholdItem[];
};

export type HouseholdResponse = {
  household: HouseholdItem;
};

export type InviteItem = {
  token: string;
  expiresAt: string;
};

export type InviteResponse = {
  invite: InviteItem;
};
