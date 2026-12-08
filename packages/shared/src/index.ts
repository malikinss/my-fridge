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
