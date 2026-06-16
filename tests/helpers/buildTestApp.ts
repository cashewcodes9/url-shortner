import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { rm } from "node:fs/promises";
import type { FastifyInstance } from "fastify";

export interface TestContext {
  app: FastifyInstance;
  cleanup: () => Promise<void>;
}

// Builds the app against an isolated, throwaway data file.
// Call once per test file (in beforeAll) — each file gets its own clean store.
export async function buildTestApp(): Promise<TestContext> {
  const dataFile = join(tmpdir(), `urls-test-${randomUUID()}.json`);
  process.env.DATA_FILE = dataFile; // must be set BEFORE importing the app

  const { buildApp } = await import("../../src/app.js");
  const app = await buildApp({ logger: false });
  await app.ready();

  const cleanup = async () => {
    await app.close();
    await rm(dataFile, { force: true });
  };

  return { app, cleanup };
}

// extract the short code from a returned shortUrl
export const codeOf = (shortUrl: string) => new URL(shortUrl).pathname.replace(/^\//, "");
