# ShortLink — URL Shortening Service

A URL shortening REST API built with **Node.js**, **Fastify**, and **TypeScript**. Encodes long URLs into 6-character short codes and decodes them back to the original URL. Short codes are persisted to **PostgreSQL** (via Prisma) so they survive server restarts.

---

## Tech Stack

- **Runtime:** Node.js 20+
- **Framework:** Fastify
- **Language:** TypeScript (strict mode, ESM, `nodenext` module resolution)
- **Database:** PostgreSQL, via Prisma ORM (local dev/tests run it through Docker Compose)
- **Validation:** Fastify JSON Schema (Ajv)
- **Code generation:** nanoid (crypto-secure random codes)
- **Testing:** Vitest — unit (mocked Prisma client), integration (app.inject), and E2E (real HTTP)
- **Linting / Formatting:** ESLint 9 flat config + typescript-eslint + Prettier

---

## Getting Started

### Prerequisites

- Node.js 20.6 or higher
- Yarn
- Docker (for local PostgreSQL via Docker Compose)
- Make (optional — every command below also has a plain `yarn`/`docker` equivalent; see [Available Commands](#available-commands))

### Installation

```bash
git clone <repository-url>
cd the-shortest-url-bgfcst
make setup   # install deps, start Postgres, run migrations
```

`make setup` runs `install` → `db-up` → `db-migrate`. Run `make help` at any time to list every available command.

### Environment

Copy the example env file and adjust if needed:

```bash
cp .env.example .env
```

Available variables (all optional — defaults work out of the box against the bundled Docker Compose Postgres):

| Variable            | Default                                                                 | Description                            |
| -------------------- | ------------------------------------------------------------------------ | --------------------------------------- |
| `PORT`               | `3000`                                                                    | Port the server listens on              |
| `HOST`               | `127.0.0.1`                                                               | Host the server binds to                |
| `DATABASE_URL`       | `postgresql://postgres:postgres@localhost:5432/shortest_url?schema=public`      | Connection string for the app database  |
| `TEST_DATABASE_URL`  | `postgresql://postgres:postgres@localhost:5432/shortest_url_test?schema=public` | Connection string used by the test suite |

### Database

```bash
make db-up       # starts Postgres via Docker Compose (app + test databases)
make db-migrate  # applies Prisma migrations to DATABASE_URL
```

`make db-up` starts a single Postgres container with two databases: `shortest_url` (dev) and `shortest_url_test` (created once via `docker/init-test-db.sql` on first container creation — if you had an older volume around before this existed, run `docker compose down -v` once to recreate it). `make db-studio` opens Prisma Studio to browse data, and `make db-down` stops the container.

---

## Running the App

### Development (watch mode)

```bash
make db-up   # if not already running
make dev
```

Starts the server with `tsx watch` — restarts automatically on file changes. Loads `.env` via Node's native `--env-file` flag.

### Production

```bash
make build   # compile TypeScript to dist/
make prod    # run the compiled output with node
```

---

## API Reference

Both endpoints accept and return `application/json`.

### Encode — `POST /encode`

Encodes a long URL into a short code.

**Request body:**

```json
{
  "longUrl": "https://codesubmit.io/library/react"
}
```

**Responses:**

| Status | Description                                        |
| ------ | -------------------------------------------------- |
| `201`  | Successfully created — returns the short URL       |
| `400`  | Missing, empty, or invalid URL / unexpected fields |

**201 response body:**

```json
{
  "shortUrl": "http://localhost:3000/GeAi9K"
}
```

**400 response body:**

```json
{
  "error": "The 'longUrl' field is not a valid URL."
}
```

---

### Decode — `GET /decode/:shortUrl`

Decodes a short code back to the original URL.

**URL parameter:** `shortUrl` — the 6-character code returned by `/encode`

**Example:** `GET /decode/GeAi9K`

**Responses:**

| Status | Description                                         |
| ------ | --------------------------------------------------- |
| `200`  | Successfully decoded — returns the original URL     |
| `400`  | Malformed code (wrong length or invalid characters) |
| `404`  | Well-formed code that was never issued              |

**200 response body:**

```json
{
  "longUrl": "https://codesubmit.io/library/react"
}
```

**400 / 404 response body:**

```json
{
  "error": "Short code was never issued."
}
```

---

## Testing

```bash
make db-up  # required for integration/e2e tests
```

### Run all tests

```bash
make test
```

### Run with coverage

```bash
make test-coverage
```

### Watch mode

```bash
make test-watch
```

The test suite has three layers:

| Layer       | Location             | Tool         | Description                                            |
| ----------- | --------------------- | ------------ | -------------------------------------------------------- |
| Unit        | `tests/unit/`         | Vitest       | Repository logic in isolation, against a mocked Prisma client — no Docker/DB needed |
| Integration | `tests/integration/`  | app.inject() | Full route pipeline against the real test database, no real socket |
| E2E         | `tests/e2e/`          | fetch        | Round-trip over a real HTTP port, against the real test database |

Integration and E2E tests share one Postgres database (`shortest_url_test`), truncated before each test file via `tests/helpers/resetDb.ts`. A Vitest `globalSetup` (`tests/globalSetup.ts`) applies migrations to it once before the run. Because the database is shared, `vitest.config.ts` sets `fileParallelism: false` so test files run sequentially rather than racing each other's truncates/inserts.

---

## Project Structure

```
Makefile                         # `make help` for the full command list
prisma/
└── schema.prisma              # Url model (code, longUrl, createdAt)
docker-compose.yml              # Local Postgres (dev + test databases)
docker/init-test-db.sql          # Creates the test database on first container init
src/
├── controllers/
│   ├── encodeController.ts   # POST /encode handler
│   └── decodeController.ts   # GET /decode/:shortUrl handler
├── db/
│   └── prismaClient.ts        # Singleton PrismaClient (cached on globalThis)
├── repositories/
│   └── urlRepository.ts       # Postgres access: save(longUrl), find(code)
├── services/
│   ├── config.ts               # Typed env config (PORT, HOST)
│   └── helpers.ts              # Shared helpers (ALPHABET, CODE_LENGTH, isValidCode)
├── routes/
│   └── apiRoutes.ts            # Route registration
├── schemas/
│   ├── encode.schema.ts        # Encode request/response schema + types
│   └── decode.schema.ts        # Decode request/response schema + types
├── app.ts                      # buildApp factory (used by server + tests)
└── index.ts                    # Entry point — listen on configured port
tests/
├── globalSetup.ts               # Applies Prisma migrations to the test DB once
├── helpers/
│   ├── buildTestApp.ts          # Shared test setup (resets DB, builds app)
│   └── resetDb.ts               # Truncates the urls table
├── unit/
│   └── urlRepository.unit.test.ts   # Mocked-Prisma repository tests
├── integration/
│   ├── encode.integration.test.ts
│   └── decode.integration.test.ts
└── e2e/
    └── urlShortner.e2e.test.ts
```

---

## Design Decisions

**Random codes over a sequential counter.** The initial design used a base62-encoded counter (starting at 62⁵ to guarantee 6-character codes). This was replaced with nanoid's `customAlphabet` — crypto-secure random 6-character codes from a base62 alphabet (62⁶ ≈ 56.8 billion codes). Sequential codes are guessable; random codes are not.

**PostgreSQL over file-based storage, via Prisma.** The original file-based store (in-memory map + atomic JSON writes) was replaced with Postgres to support real persistence and concurrent access at scale. `code` is the Prisma `@id` directly — it's the only lookup key, so a surrogate autoincrement id would just add a second, unused index.

**Collision handling via the DB's UNIQUE constraint, not check-then-set.** The old approach checked `if (data.urls[code])` before writing, which was only safe because Node is single-threaded and there was no `await` between the check and the write. Under Postgres with a connection pool and concurrent requests, that check-then-set pattern is a race. `urlRepository.save()` instead just attempts the insert and catches a unique-violation (Prisma error `P2002`), retrying with a fresh code — the database itself is the arbiter, not application logic.

**Singleton Prisma client.** `src/db/prismaClient.ts` caches one `PrismaClient` on `globalThis` and exports it, so re-importing the module (e.g. across test files that dynamically import `src/app.js`) never spins up a second connection pool against the same process.

**Repository pattern, factory function rather than a class.** `src/repositories/urlRepository.ts` exports `createUrlRepository(client)`, returning `{ save, find }` closures, plus a ready-to-use `urlRepository` wired to the singleton client for production use. This keeps the same "plain function module" ergonomics the rest of the codebase already uses (`config.ts`, `helpers.ts`), while letting unit tests construct a repository against a mocked client instead of mocking a whole module.

**Fastify JSON Schema validation.** Request validation is declared as JSON Schema on the route, not as imperative `if` checks in the controller. Fastify compiles schemas into fast validators via Ajv and auto-returns 400s before the handler runs. The `additionalProperties: false` flag (with `removeAdditional` disabled) rejects unexpected fields rather than silently stripping them. Response schemas are also declared, which enables Fastify's fast-json-stringify serialization and documents the output contract.

**`buildApp` factory for testability.** Separating app construction (`app.ts`) from server startup (`index.ts`) means tests can import the configured app without opening a real port, using Fastify's `app.inject()` for fast in-process route testing. `buildApp` calls `prisma.$connect()` up front (so a bad `DATABASE_URL` fails fast at startup instead of on the first request) and registers a Fastify `onClose` hook to `prisma.$disconnect()` on shutdown.

---

## Available Commands

All commands are orchestrated through the `Makefile` (run `make help` to list them from the terminal); each one just wraps the equivalent `yarn`/`docker` command, so use whichever you prefer.

| Make                     | Yarn / underlying command   | Description                                     |
| ------------------------- | ---------------------------- | ------------------------------------------------ |
| `make setup`             | —                            | First-time setup: install deps, start Postgres, run migrations |
| `make install`           | `yarn install`               | Install dependencies (runs `prisma generate` via postinstall) |
| `make dev`               | `yarn dev`                   | Start in watch mode (tsx)                        |
| `make build`             | `yarn build`                 | Compile TypeScript to `dist/`                    |
| `make start`             | `yarn start`                 | Run the app with tsx (no watch)                  |
| `make prod`              | `yarn prod`                  | Compile then run the app from `dist/`            |
| `make db-up`             | `yarn db:up`                 | Start Postgres via Docker Compose                |
| `make db-down`           | `yarn db:down`               | Stop the Postgres container                      |
| `make db-migrate`        | `yarn db:migrate`            | Create/apply Prisma migrations (dev database)    |
| `make db-migrate-deploy` | `yarn db:migrate:deploy`     | Apply committed migrations (no schema diffing)   |
| `make db-generate`       | `yarn db:generate`           | Regenerate the Prisma client                     |
| `make db-studio`         | `yarn db:studio`             | Open Prisma Studio to browse data                |
| `make test`              | `yarn test`                  | Run all tests (unit + integration + E2E)         |
| `make test-coverage`     | `yarn test:coverage`         | Run tests with coverage report                   |
| `make test-watch`        | `yarn test:watch`            | Run tests in watch mode                          |
| `make lint`              | `yarn lint`                  | Run ESLint                                       |
| `make lint-fix`          | `yarn lint:fix`               | Run ESLint with auto-fix                         |
| `make format`            | `yarn format`                 | Format all files with Prettier                   |
| `make format-check`      | `yarn format:check`           | Check formatting without writing                 |
| `make typecheck`         | `yarn typecheck`              | Type-check without emitting files                |
