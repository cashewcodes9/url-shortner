import type { FastifyInstance } from "fastify";
import { resetDb } from "./resetDb.js";

export interface TestContext {
  app: FastifyInstance;
  cleanup: () => Promise<void>;
}

// Builds the app against the shared test database, truncated first so each
// test file starts clean. Call once per test file (in beforeAll).
export async function buildTestApp(): Promise<TestContext> {
  await resetDb();

  const { buildApp } = await import("../../src/app.js");
  const app = await buildApp({ logger: false });
  await app.ready();

  const cleanup = async () => {
    await app.close();
  };

  return { app, cleanup };
}

// extract the short code from a returned shortUrl
export const codeOf = (shortUrl: string) => new URL(shortUrl).pathname.replace(/^\//, "");
