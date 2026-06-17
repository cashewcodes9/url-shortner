import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildTestApp, codeOf } from "../helpers/buildTestApp.js";

let app: FastifyInstance;
let cleanup: () => Promise<void>;

interface DecodeResponse {
  longUrl: string;
}

interface EncodeResponse {
  shortUrl: string;
}

beforeAll(async () => {
  ({ app, cleanup } = await buildTestApp());
});

afterAll(async () => {
  await cleanup();
});

describe("GET /decode/:shortUrl", () => {
  it("returns the original URL for a code that was previously created", async () => {
    const original = "https://example.com/known";

    const encodeRes = await app.inject({
      method: "POST",
      url: "/encode",
      payload: { longUrl: original },
    });
    const { shortUrl } = encodeRes.json<EncodeResponse>();
    const code = codeOf(shortUrl);

    const res = await app.inject({ method: "GET", url: `/decode/${code}` });
    expect(res.statusCode).toBe(200);
    const body = res.json<DecodeResponse>();
    expect(body.longUrl).toBe(original);
  });

  it("returns not found for a well formed code that was never created", async () => {
    const res = await app.inject({ method: "GET", url: "/decode/zzzzzz" });
    expect(res.statusCode).toBe(404);
  });

  it("rejects a code that is too short", async () => {
    const res = await app.inject({ method: "GET", url: "/decode/abc" });
    expect(res.statusCode).toBe(400);
  });

  it("rejects a code that is too long", async () => {
    const res = await app.inject({ method: "GET", url: "/decode/abcdefg" });
    expect(res.statusCode).toBe(400);
  });

  it("rejects a code that contains characters outside the alphabet", async () => {
    const res = await app.inject({ method: "GET", url: "/decode/abc_12" });
    expect(res.statusCode).toBe(400);
  });
});
