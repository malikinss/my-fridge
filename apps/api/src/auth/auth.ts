import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { createDb } from "../db";
import * as schema from "./schema";

// A Worker gets its settings (env) only inside a request,
// so we build the auth object per request instead of once at the top.
export function createAuth(env: CloudflareBindings) {
  return betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(createDb(env.DATABASE_URL), {
      provider: "pg",
      schema,
    }),
    // Password login is only a local test tool. Real users will sign in
    // with a magic link (module 17) and Google (module 18).
    emailAndPassword: { enabled: env.APP_ENV === "development" },
  });
}

export type Auth = ReturnType<typeof createAuth>;
