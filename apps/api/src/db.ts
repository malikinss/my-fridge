import { drizzle } from "drizzle-orm/neon-http";

export function createDb(databaseUrl: string) {
  return drizzle(databaseUrl);
}

export type Db = ReturnType<typeof createDb>;
