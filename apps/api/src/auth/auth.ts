import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { magicLink } from "better-auth/plugins/magic-link";
import { createDb } from "../db";
import { sendEmail } from "./email";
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
    socialProviders: {
      google: {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        // Always show the account picker, so you can choose which Google account to use.
        prompt: "select_account",
      },
    },
    plugins: [
      magicLink({
        // The link works once and for 5 minutes (the default).
        sendMagicLink: async ({ email, url }) => {
          await sendEmail(env, {
            to: email,
            subject: "Sign in to My Fridge",
            text: `Open this link to sign in. It works once, for 5 minutes:\n${url}`,
          });
        },
      }),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;
