export const APP_NAME = "My Fridge";

export type HealthResponse = {
  status: "ok";
  app: string;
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
