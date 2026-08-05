# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Package manager is Yarn. A `Makefile` wraps every command below (`make db-up`, `make dev`, `make test`, etc. — run `make help` for the full list); use whichever form is convenient.

```bash
yarn db:up             # start Postgres via Docker Compose (dev + test databases)
yarn db:migrate        # create/apply Prisma migrations against DATABASE_URL
yarn db:studio         # browse data via Prisma Studio
yarn dev               # start with tsx watch (loads .env via --env-file)
yarn build             # compile TypeScript to dist/
yarn prod              # run compiled output from dist/
yarn test              # run all tests (unit + integration + e2e) via Vitest
yarn test:watch        # Vitest watch mode
yarn test:coverage     # Vitest with v8 coverage
yarn lint              # ESLint
yarn lint:fix
yarn typecheck         # tsc --noEmit
yarn format / format:check   # Prettier
```

Run a single test file: `yarn vitest run tests/unit/urlRepository.unit.test.ts`
Run tests matching a name: `yarn vitest run -t "some test name"`

`yarn db:up` must be running before `yarn dev`/`yarn test` — the app fails fast on startup (`prisma.$connect()` in `buildApp`) if Postgres isn't reachable.

## Architecture

Fastify + TypeScript URL shortener, backed by PostgreSQL via Prisma. Short codes are generated randomly (nanoid `customAlphabet`, base62, default 6 chars), not sequentially.

**Request flow:** `src/routes/apiRoutes.ts` wires `POST /encode` and `GET /decode/:shortUrl` to their controllers, each with a Fastify JSON Schema (`src/schemas/*.schema.ts`) for request/response validation and typing (via `json-schema-to-ts`). Controllers (`src/controllers/`) contain the HTTP-level logic (input validation, status codes); actual storage logic lives in `src/repositories/urlRepository.ts`.

**`src/app.ts`** exports `buildApp()`, a factory that constructs the Fastify instance, calls `prisma.$connect()` (fail fast on a bad `DATABASE_URL`), registers an `onClose` hook to `prisma.$disconnect()`, then registers routes. `src/index.ts` is the only place that calls `app.listen()`. Tests import `buildApp` directly and use `app.inject()`/a real port instead of going through `index.ts`.

**DB client singleton (`src/db/prismaClient.ts`):** caches one `PrismaClient` on `globalThis` and exports it, so re-importing the module (e.g. across test files that dynamically import `src/app.js`) never spins up a second connection pool in the same process.

**Repository (`src/repositories/urlRepository.ts`):** exports `createUrlRepository(client: PrismaClient)` — a factory returning `{ save, find }` closures — plus `urlRepository`, a ready-to-use instance wired to the singleton client for controllers. `save()` generates a code, attempts an insert, and retries (capped at `MAX_INSERT_ATTEMPTS = 5`) on a Prisma `P2002` unique-constraint error rather than checking existence first — under a real connection pool, check-then-set is a race; letting the DB's UNIQUE constraint arbitrate isn't. `find()` is a plain `findUnique` lookup. Both are async now (the old in-memory `getUrl` was synchronous — `decodeController.ts` awaits `urlRepository.find(...)`).

**Schema (`prisma/schema.prisma`):** single `Url` model, `code` is the `@id` directly (it's the only lookup key — no surrogate autoincrement id), mapped to table `urls`.

**Config:** env vars (`PORT`, `HOST`) are read via `src/services/config.ts`; `ALPHABET`/`CODE_LENGTH` are read directly from `process.env` in `src/services/helpers.ts`; `DATABASE_URL` is read directly by Prisma via `env("DATABASE_URL")` in `schema.prisma`. `config.ts` itself isn't currently imported anywhere in `src` — pre-existing, not load-bearing.

**Decode validation:** `isValidCode()` in `src/services/helpers.ts` distinguishes a malformed code (wrong length / invalid characters → 400) from a well-formed but unissued code (→ 404) — this check still runs before hitting the repository.

## Testing

Three layers under `tests/`, all run by Vitest (`vitest.config.ts` includes `tests/**/*.test.ts`):

- `tests/unit/` — `urlRepository` logic against a mocked `PrismaClient` (`vitest-mock-extended`'s `mockDeep`) — no Docker/DB needed, tests the collision-retry loop and error propagation directly
- `tests/integration/` — full route pipeline via `app.inject()`, against the real test database
- `tests/e2e/` — round-trip over a real HTTP port via `fetch`, against the real test database

Integration/e2e tests share one Postgres database (`shortest_url_test`, created alongside the dev DB via `docker/init-test-db.sql` on first container init). `tests/helpers/resetDb.ts` truncates the `urls` table; `tests/helpers/buildTestApp.ts` calls it before building the app for each test file. `tests/globalSetup.ts` runs `prisma migrate deploy` against `TEST_DATABASE_URL` once before the whole run. Because the DB is shared, `vitest.config.ts` sets `fileParallelism: false` — test files run sequentially rather than racing each other's truncates/inserts. Use `codeOf(shortUrl)` from `buildTestApp.ts` to extract just the short code from a returned URL.

## TypeScript notes

Strict mode with `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` enabled — indexed lookups return `T | undefined` and optional properties can't be assigned `undefined` explicitly unless typed to allow it. Module system is `nodenext`/ESM: internal imports use explicit `.js` extensions even though source files are `.ts`.
