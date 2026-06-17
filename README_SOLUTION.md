# ShortLink — URL Shortening Service

A URL shortening REST API built with **Node.js**, **Fastify**, and **TypeScript**. Encodes long URLs into 6-character short codes and decodes them back to the original URL. Short codes are persisted to a local JSON file so they survive server restarts.

---

## Tech Stack

- **Runtime:** Node.js 20+
- **Framework:** Fastify
- **Language:** TypeScript (strict mode, ESM, `nodenext` module resolution)
- **Validation:** Fastify JSON Schema (Ajv)
- **Code generation:** nanoid (crypto-secure random codes)
- **Testing:** Vitest — unit, integration (app.inject), and E2E (real HTTP)
- **Linting / Formatting:** ESLint 9 flat config + typescript-eslint + Prettier

---

## Getting Started

### Prerequisites

- Node.js 20.6 or higher
- Yarn

### Installation

```bash
git clone <repository-url>
cd the-shortest-url-bgfcst
yarn install
```

### Environment

Copy the example env file and adjust if needed:

```bash
cp .env.example .env
```

Available variables (all optional — defaults work out of the box):

| Variable    | Default              | Description                        |
|-------------|----------------------|------------------------------------|
| `PORT`      | `3000`               | Port the server listens on         |
| `HOST`      | `127.0.0.1`            | Host the server binds to           |
| `DATA_FILE` | `./data/urls.json`   | Path to the local persistence file |

---

## Running the App

### Development (watch mode)

```bash
yarn dev
```

Starts the server with `tsx watch` — restarts automatically on file changes. Loads `.env` via Node's native `--env-file` flag.

### Production

```bash
yarn build   # compile TypeScript to dist/
yarn prod    # run the compiled output with node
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

| Status | Description                                      |
|--------|--------------------------------------------------|
| `201`  | Successfully created — returns the short URL     |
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

| Status | Description                                               |
|--------|-----------------------------------------------------------|
| `200`  | Successfully decoded — returns the original URL           |
| `400`  | Malformed code (wrong length or invalid characters)       |
| `404`  | Well-formed code that was never issued                    |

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

### Run all tests

```bash
yarn test
```

### Run with coverage

```bash
yarn test:coverage
```

### Watch mode

```bash
yarn test:watch
```

The test suite has three layers:

| Layer         | Location                         | Tool           | Description                                              |
|---------------|----------------------------------|----------------|----------------------------------------------------------|
| Unit          | `tests/unit/`                    | Vitest         | Store logic in isolation — save, lookup, persistence     |
| Integration   | `tests/integration/`             | app.inject()   | Full route pipeline without a real socket                |
| E2E           | `tests/e2e/`                     | fetch           | Round-trip over a real HTTP port                         |

Each test suite runs against an isolated temporary data file so the real `./data/urls.json` is never touched.

---

## Project Structure

```
src/
├── controllers/
│   ├── encodeController.ts   # POST /encode handler
│   └── decodeController.ts   # GET /decode/:shortUrl handler
├── modules/
│   ├── config.ts             # Typed env config (PORT, HOST, DATA_FILE)
│   ├── helpers.ts            # Shared helpers (isValidCode, codeOf)
│   └── storeUrl.ts           # In-memory store + file persistence
├── routes/
│   └── apiRoutes.ts          # Route registration
├── schemas/
│   ├── encode.schema.ts      # Encode request/response schema + types
│   └── decode.schema.ts      # Decode request/response schema + types
├── app.ts                    # buildApp factory (used by server + tests)
└── index.ts                  # Entry point — listen on configured port
tests/
├── helpers/
│   └── buildTestApp.ts       # Shared test setup (isolated store + app)
├── unit/
│   └── storeUrl.unit.test.ts
├── integration/
│   ├── encode.integration.test.ts
│   └── decode.integration.test.ts
└── e2e/
    └── urlShortner.e2e.test.ts
```

---

## Design Decisions

**Random codes over a sequential counter.** The initial design used a base62-encoded counter (starting at 62⁵ to guarantee 6-character codes). This was replaced with nanoid's `customAlphabet` — crypto-secure random 6-character codes from a base62 alphabet (62⁶ ≈ 56.8 billion codes). Sequential codes are guessable; random codes are not. A collision-retry loop in `saveUrl` handles the astronomically rare case where a generated code already exists.

**File persistence over pure in-memory.** The spec allows in-memory storage. Persistence was added deliberately so short URLs survive server restarts — a reasonable expectation for any real shortener. The store keeps an in-memory map as the source of truth for reads (no disk I/O on decode), and writes atomically to disk on every encode. Atomic writes use a write-to-temp-then-rename pattern: `rename` is an OS-level atomic operation on the same filesystem, so a crash mid-write can never corrupt the data file.

**Serialized write queue.** Because `await` yields control between requests, two concurrent encodes could race on the same temp file. A chained promise (`writeChain`) serializes all writes, forcing them to run strictly one at a time without blocking reads.

**Fastify JSON Schema validation.** Request validation is declared as JSON Schema on the route, not as imperative `if` checks in the controller. Fastify compiles schemas into fast validators via Ajv and auto-returns 400s before the handler runs. The `additionalProperties: false` flag (with `removeAdditional` disabled) rejects unexpected fields rather than silently stripping them. Response schemas are also declared, which enables Fastify's fast-json-stringify serialization and documents the output contract.

**`buildApp` factory for testability.** Separating app construction (`app.ts`) from server startup (`index.ts`) means tests can import the configured app without opening a real port, using Fastify's `app.inject()` for fast in-process route testing.

---

## Available Scripts

| Script               | Description                                  |
|----------------------|----------------------------------------------|
| `yarn dev`           | Start in watch mode (tsx)                    |
| `yarn build`         | Compile TypeScript to `dist/`                |
| `yarn prod`          | Run compiled output with node                |
| `yarn test`          | Run all tests (unit + integration + E2E)     |
| `yarn test:coverage` | Run tests with coverage report               |
| `yarn test:watch`    | Run tests in watch mode                      |
| `yarn lint`          | Run ESLint                                   |
| `yarn lint:fix`      | Run ESLint with auto-fix                     |
| `yarn format`        | Format all files with Prettier               |
| `yarn format:check`  | Check formatting without writing             |
| `yarn typecheck`     | Type-check without emitting files            |