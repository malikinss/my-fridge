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

2. Create a free Postgres database on [Neon](https://neon.com). For local work, use a separate `dev` branch (see [Environments](#environments)) and copy its pooled connection string.

3. Create the local secrets file for the API. Put the connection string, a random `BETTER_AUTH_SECRET` (`openssl rand -base64 32`) and the Google client ID and secret into it:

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
- Your households: http://localhost:8787/households

## API

| Method   | Path                              | What it does                                                                                   |
| -------- | --------------------------------- | ---------------------------------------------------------------------------------------------- |
| `GET`    | `/households`                     | Households of the signed-in user, with their `role` in each                                    |
| `POST`   | `/households`                     | Create a household: `{ name }`. The creator becomes its `owner`                                |
| `GET`    | `/households/:hid/locations`      | Locations of the household                                                                     |
| `POST`   | `/households/:hid/locations`      | Create a location: `{ name, kind }`                                                            |
| `PATCH`  | `/households/:hid/locations/:id`  | Change `name` and/or `kind`                                                                    |
| `DELETE` | `/households/:hid/locations/:id`  | Delete a location without stock                                                                |
| `GET`    | `/households/:hid/categories`     | Categories of the household                                                                    |
| `POST`   | `/households/:hid/categories`     | Create a category: `{ name }`                                                                  |
| `PATCH`  | `/households/:hid/categories/:id` | Rename a category: `{ name }`                                                                  |
| `DELETE` | `/households/:hid/categories/:id` | Delete a category (its products stay, without a category)                                      |
| `GET`    | `/households/:hid/products`       | Products of the household                                                                      |
| `POST`   | `/households/:hid/products`       | Create a product: `{ name, unit }` plus optional fields                                        |
| `PATCH`  | `/households/:hid/products/:id`   | Change any product field                                                                       |
| `DELETE` | `/households/:hid/products/:id`   | Delete a product without stock                                                                 |
| `POST`   | `/households/:hid/invites`        | Create an invite: returns a one-time `token` that works for 7 days                             |
| `POST`   | `/invites/accept`                 | Join a household with an invite: `{ token }`                                                   |
| `GET`    | `/me`                             | The signed-in user, or `401`                                                                   |
| `POST`   | `/api/auth/sign-up/email`         | Create a user: `{ email, password, name }` (development only)                                  |
| `POST`   | `/api/auth/sign-in/email`         | Sign in: `{ email, password }`, sets the session cookie (development only)                     |
| `POST`   | `/api/auth/sign-out`              | Sign out and clear the session cookie                                                          |
| `POST`   | `/api/auth/sign-in/magic-link`    | Email a sign-in link: `{ email, callbackURL? }`                                                |
| `GET`    | `/api/auth/magic-link/verify`     | The link from the email: signs in, sets the session cookie, redirects to `callbackURL`         |
| `POST`   | `/api/auth/sign-in/social`        | Start Google sign-in: `{ provider: "google", callbackURL? }`, returns the Google `url` to open |
| `GET`    | `/api/auth/callback/google`       | Google sends the user back here: signs in, sets the session cookie, redirects to `callbackURL` |

Errors come back as JSON: `{ "error": "...", "issues": [...] }`.

Everything except `/health`, `/health/db` and `/api/auth/*` needs a signed-in user. Without a valid session cookie the API answers `401 { "error": "Not signed in" }`, even for paths that do not exist.

`:hid` is a household id. Paths under `/households/:hid/` work only for members of that household. Everyone else gets `404 { "error": "Household not found" }`, the same answer as for a household that does not exist.

An invite token is shown once, when it is created. The database keeps only its SHA-256 hash. A token works once and for 7 days. Unknown, used and expired tokens all get `404 { "error": "Invite not found" }`. A member who accepts an invite to their own household stays as they are, and the invite stays unused.

Auth routes under `/api/auth/*` are handled by [Better Auth](https://www.better-auth.com). A `POST` that sends a session cookie must also send an `Origin` header (CSRF protection).

In development the magic link email is not sent: the link is printed in the terminal where `pnpm --filter api dev` runs. On staging and production it is sent through [Resend](https://resend.com).

Google sign-in needs an OAuth client from the [Google Cloud Console](https://console.cloud.google.com/auth/clients). Its authorized redirect URIs must include `<API URL>/api/auth/callback/google` for every environment that uses it. Put its ID and secret into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. If someone already signed in with a magic link, signing in with Google using the same email opens the same account.

## Environments

| Environment | Where it runs                   | Web worker                 | API worker                 | Neon branch  |
| ----------- | ------------------------------- | -------------------------- | -------------------------- | ------------ |
| development | your computer, `pnpm dev`       | local (Vite)               | local                      | `dev`        |
| staging     | Cloudflare, `deploy:staging`    | `my-fridge-web-staging`    | `my-fridge-api-staging`    | `staging`    |
| production  | Cloudflare, `deploy:production` | `my-fridge-web-production` | `my-fridge-api-production` | `production` |

Every merge to `main` deploys automatically (`.github/workflows/deploy.yml`). After the CI checks pass, staging gets the database migrations, the API and the web app, then a smoke test. Production does the same after a manual approval in GitHub Actions.

To deploy by hand, run `pnpm --filter api deploy:staging` and `pnpm --filter web deploy:staging` (or `:production`).

GitHub Actions needs these secrets:

| Where                    | Secret                                           |
| ------------------------ | ------------------------------------------------ |
| Repository               | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`  |
| Environment `staging`    | `DATABASE_URL` from the Neon `staging` branch    |
| Environment `production` | `DATABASE_URL` from the Neon `production` branch |

The web worker only serves the static files that Vite builds into `apps/web/dist`. The page shows which environment it was built for.

`GET /health` shows which environment answered. Each worker has its own `DATABASE_URL`, `BETTER_AUTH_SECRET`, `RESEND_API_KEY`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` secrets. To set or change one:

```bash
pnpm --filter api exec wrangler secret put DATABASE_URL --env staging
```

Never commit connection strings. Locally they live in `apps/api/.dev.vars`, which Git ignores.

## Scripts

| Command                               | What it does                                                |
| ------------------------------------- | ----------------------------------------------------------- |
| `pnpm dev`                            | Run web and api in development mode                         |
| `pnpm build`                          | Build all packages                                          |
| `pnpm typecheck`                      | Type-check all packages                                     |
| `pnpm test`                           | Run all tests once                                          |
| `pnpm --filter api test:watch`        | Re-run api tests on every save                              |
| `pnpm lint`                           | Lint the whole repository with ESLint                       |
| `pnpm format`                         | Format all files with Prettier                              |
| `pnpm format:check`                   | Check formatting without changing files                     |
| `pnpm check`                          | Run all CI checks: format, lint, types, tests and build     |
| `pnpm --filter api db:generate`       | Create a migration from changes in `apps/api/src/schema.ts` |
| `pnpm --filter api db:migrate`        | Apply new migrations to the database                        |
| `pnpm --filter api db:seed`           | Fill the database with test data                            |
| `pnpm --filter api deploy:staging`    | Deploy the API to staging                                   |
| `pnpm --filter api deploy:production` | Deploy the API to production                                |
| `pnpm --filter web deploy:staging`    | Build and deploy the web app to staging                     |
| `pnpm --filter web deploy:production` | Build and deploy the web app to production                  |
