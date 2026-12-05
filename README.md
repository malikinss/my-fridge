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

```bash
pnpm install
pnpm dev
```

- Web: http://localhost:5173
- API: http://localhost:8787/health

## Scripts

| Command             | What it does                            |
| ------------------- | --------------------------------------- |
| `pnpm dev`          | Run web and api in development mode     |
| `pnpm build`        | Build all packages                      |
| `pnpm typecheck`    | Type-check all packages                 |
| `pnpm lint`         | Lint the whole repository with ESLint   |
| `pnpm format`       | Format all files with Prettier          |
| `pnpm format:check` | Check formatting without changing files |
