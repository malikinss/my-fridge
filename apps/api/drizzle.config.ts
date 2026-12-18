import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

// Locally the URL comes from .dev.vars. In CI there is no such file:
// the workflow passes DATABASE_URL as an environment variable instead.
if (existsSync(".dev.vars")) {
  process.loadEnvFile(".dev.vars");
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL is missing: add it to apps/api/.dev.vars or set it in the environment",
  );
}

export default defineConfig({
  dialect: "postgresql",
  schema: ["./src/schema.ts", "./src/auth/schema.ts"],
  out: "./drizzle",
  dbCredentials: { url: databaseUrl },
});
