import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildTestApp, codeOf } from "../helpers/buildTestApp.js";

let app: FastifyInstance;
let cleanup: () => Promise<void>;

interface EncodeResponse {
  shortUrl: string;
}

beforeAll(async () => {
  ({ app, cleanup } = await buildTestApp());
});

afterAll(async () => {
  await cleanup();
});

describe("POST /encode", () => {
  it("creates a short code when given a valid URL", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/encode",
      payload: { longUrl: "https://example.com/a/long/path" },
    });

    expect(res.statusCode).toBe(201);
    const body = res.json<EncodeResponse>();
    expect(typeof body.shortUrl).toBe("string");
    expect(codeOf(body.shortUrl)).toMatch(/^[0-9A-Za-z]{6}$/);
  });

  it("rejects a request that is missing the longUrl field", async () => {
    const res = await app.inject({ method: "POST", url: "/encode", payload: {} });
    expect(res.statusCode).toBe(400);
  });

  it("rejects a request where longUrl is an empty string", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/encode",
      payload: { longUrl: "" },
    });
    expect(res.statusCode).toBe(400);
  });

  it("rejects a value that is not a valid URL", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/encode",
      payload: { longUrl: "not-a-url" },
    });
    expect(res.statusCode).toBe(400);
  });

  it("rejects a request that includes unexpected extra fields", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/encode",
      payload: { longUrl: "https://example.com/x", surprise: true },
    });
    expect(res.statusCode).toBe(400);
  });
});
