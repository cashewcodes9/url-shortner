// tests/e2e/shortener.e2e.test.ts
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { rm } from "node:fs/promises";
import type { FastifyInstance } from "fastify";
import { codeOf } from "../helpers/buildTestApp.js";

// Point the store at a throwaway file BEFORE the app is imported, so the
// real ./data/urls.json is never touched.
const TMP_DATA = join(tmpdir(), `urls-e2e-${Date.now()}.json`);
process.env.DATA_FILE = TMP_DATA;

let app: FastifyInstance;
let baseUrl: string;

interface EncodeResponse {
  shortUrl: string;
}

interface DecodeResponse {
  longUrl: string;
}

beforeAll(async () => {
  const { buildApp } = await import("../../src/app.js"); // dynamic: after env set
  app = await buildApp({ logger: false });
  baseUrl = await app.listen({ port: 0, host: "127.0.0.1" }); // OS-assigned port
});

afterAll(async () => {
  await app.close();
  await rm(TMP_DATA, { force: true });
});

const postEncode = (longUrl: unknown) =>
  fetch(`${baseUrl}/encode`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ longUrl }),
  });

describe("URL shortener — E2E", () => {
  it("encodes a valid URL and returns 201 with a shortUrl", async () => {
    const res = await postEncode("https://example.com/some/long/path");
    expect(res.status).toBe(201);

    const body = (await res.json()) as unknown as EncodeResponse;
    expect(typeof body.shortUrl).toBe("string");
    expect(codeOf(body.shortUrl)).toMatch(/^[0-9A-Za-z]{6}$/);
  });

  it(" encodes a URL and decodes it to return the original URL", async () => {
    const original = "https://example.com/round-trip";

    const { shortUrl } = (await (await postEncode(original)).json()) as unknown as EncodeResponse;
    const res = await fetch(`${baseUrl}/decode/${codeOf(shortUrl)}`);

    expect(res.status).toBe(200);
    const { longUrl } = (await res.json()) as unknown as DecodeResponse;
    expect(longUrl).toBe(original);
  });

  it("rejects a missing longUrl with 400 error code+", async () => {
    const res = await fetch(`${baseUrl}/encode`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({}),
    });
    expect(res.status).toBe(400);
  });

  it("rejects an invalid URL with 400 error code", async () => {
    const res = await postEncode("not-a-real-url");
    expect(res.status).toBe(400);
  });

  it("returns 404 for a well-formed but unknown code", async () => {
    const res = await fetch(`${baseUrl}/decode/zzzzzz`);
    expect(res.status).toBe(404);
  });

  it("returns 400 for a malformed code", async () => {
    const res = await fetch(`${baseUrl}/decode/abc`); // too short for the pattern
    expect(res.status).toBe(400);
  });
});
