import { defineConfig } from "vitest/config";

try {
  process.loadEnvFile(); // Vitest's CLI has no --env-file support, unlike tsx/node
} catch {
  // no .env present — assume the environment (e.g. CI) already provides real vars
}

const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ??
  "postgresql://postgres:postgres@localhost:5432/shortest_url_test?schema=public";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    globalSetup: ["tests/globalSetup.ts"],
    // Tests share one Postgres database (truncated between files) — running
    // files in parallel would let them race each other's TRUNCATEs/inserts.
    fileParallelism: false,
    env: {
      DATABASE_URL: testDatabaseUrl,
    },
  },
});
