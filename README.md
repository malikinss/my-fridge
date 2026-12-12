# My Fridge

A shared household inventory app. Track what is in the fridge, the freezer
and the cupboards together with everyone at home. Works on phones as a PWA.

## Project structure

| Path              | What it is                                |
| ----------------- | ----------------------------------------- |
| `apps/web`        | React + Vite frontend                     |
| `apps/api`        | Hono API on Cloudflare Workers            |
| `packages/shared` | Types and constants shared by web and api |
| `docs/adr`        | Architecture decision records             |

## Requirements

- Node.js 26 (see `.nvmrc`)
- pnpm 12

## Getting started

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Create a free Postgres database on [Neon](https://neon.com) and copy the pooled connection string.

3. Create the local secrets file for the API and put the connection string into it:

   ```bash
   cp apps/api/.dev.vars.example apps/api/.dev.vars
   ```

4. Create the database tables:

   ```bash
   pnpm --filter api db:migrate
   ```

5. Optional: fill the database with test data (a household "My home" with products, stock and a shopping list). You can run it again at any time: it replaces the old test data.

   ```bash
   pnpm --filter api db:seed
   ```

6. Start the apps:

   ```bash
   pnpm dev
   ```

- Web: http://localhost:5173
- API: http://localhost:8787/health
- Database check: http://localhost:8787/health/db
- Locations: http://localhost:8787/locations

## API

| Method                                                           | Path              | What it does                                                         |
| ---------------------------------------------------------------- | ----------------- | -------------------------------------------------------------------- |
| `GET`                                                            | `/locations`      | List all locations                                                   |
| `POST`                                                           | `/locations`      | Create a location: `{ householdId, name, kind }`                     |
| `PATCH`                                                          | `/locations/:id`  | Change `name` and/or `kind`                                          |
| `DELETE`                                                         | `/locations/:id`  | Delete a location without stock                                      |
| `GET`                                                            | `/categories`     | List all categories                                                  |
| `POST`                                                           | `/categories`     | Create a category: `{ householdId, name }`                           |
| `PATCH`                                                          | `/categories/:id` | Rename a category: `{ name }`                                        |
| `DELETE`                                                         | `/categories/:id` | Delete a category (its products stay, without a category)            |
| `GET`                                                            | `/products`       | List all products                                                    |
| `POST`                                                           | `/products`       | Create a product: `{ householdId, name, unit }` plus optional fields |
| `PATCH`                                                          | `/products/:id`   | Change any product field except `householdId`                        |
| `DELETE`                                                         | `/products/:id`   | Delete a product without stock                                       |
| Errors come back as JSON: `{ "error": "...", "issues": [...] }`. |

## Scripts

| Command                         | What it does                                                |
| ------------------------------- | ----------------------------------------------------------- |
| `pnpm dev`                      | Run web and api in development mode                         |
| `pnpm build`                    | Build all packages                                          |
| `pnpm typecheck`                | Type-check all packages                                     |
| `pnpm test`                     | Run all tests once                                          |
| `pnpm --filter api test:watch`  | Re-run api tests on every save                              |
| `pnpm lint`                     | Lint the whole repository with ESLint                       |
| `pnpm format`                   | Format all files with Prettier                              |
| `pnpm format:check`             | Check formatting without changing files                     |
| `pnpm check`                    | Run all CI checks: format, lint, types, tests and build     |
| `pnpm --filter api db:generate` | Create a migration from changes in `apps/api/src/schema.ts` |
| `pnpm --filter api db:migrate`  | Apply new migrations to the database                        |
| `pnpm --filter api db:seed`     | Fill the database with test data                            |
