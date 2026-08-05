import { describe, expect, it } from "vitest";
import { mockDeep } from "vitest-mock-extended";
import { Prisma, type PrismaClient } from "@prisma/client";
import { createUrlRepository } from "../../src/repositories/urlRepository.js";

function uniqueConstraintError(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
    code: "P2002",
    clientVersion: "test",
  });
}

const SIX_BASE62 = /^[0-9A-Za-z]{6}$/;

describe("urlRepository", () => {
  it("save() inserts a six character base62 code and returns it", async () => {
    const client = mockDeep<PrismaClient>();
    client.url.create.mockResolvedValue({ code: "abc123", longUrl: "https://example.com", createdAt: new Date() });
    const repo = createUrlRepository(client);

    const code = await repo.save("https://example.com");

    expect(code).toMatch(SIX_BASE62);
    expect(client.url.create).toHaveBeenCalledTimes(1);
    expect(client.url.create).toHaveBeenCalledWith({ data: { code, longUrl: "https://example.com" } });
  });

  it("save() retries with a fresh code on a unique constraint violation", async () => {
    const client = mockDeep<PrismaClient>();
    client.url.create
      .mockRejectedValueOnce(uniqueConstraintError())
      .mockResolvedValueOnce({ code: "def456", longUrl: "https://example.com/two", createdAt: new Date() });
    const repo = createUrlRepository(client);

    const code = await repo.save("https://example.com/two");

    expect(code).toMatch(SIX_BASE62);
    expect(client.url.create).toHaveBeenCalledTimes(2);
  });

  it("save() gives up after repeated collisions", async () => {
    const client = mockDeep<PrismaClient>();
    client.url.create.mockRejectedValue(uniqueConstraintError());
    const repo = createUrlRepository(client);

    await expect(repo.save("https://example.com/three")).rejects.toThrow(/unique short code/i);
  });

  it("save() propagates non-collision errors immediately", async () => {
    const client = mockDeep<PrismaClient>();
    const dbDown = new Error("connection refused");
    client.url.create.mockRejectedValue(dbDown);
    const repo = createUrlRepository(client);

    await expect(repo.save("https://example.com/four")).rejects.toThrow(dbDown);
    expect(client.url.create).toHaveBeenCalledTimes(1);
  });

  it("find() returns the longUrl for a code that exists", async () => {
    const client = mockDeep<PrismaClient>();
    client.url.findUnique.mockResolvedValue({
      code: "abc123",
      longUrl: "https://example.com/five",
      createdAt: new Date(),
    });
    const repo = createUrlRepository(client);

    await expect(repo.find("abc123")).resolves.toBe("https://example.com/five");
    expect(client.url.findUnique).toHaveBeenCalledWith({ where: { code: "abc123" } });
  });

  it("find() returns undefined for a code that was never issued", async () => {
    const client = mockDeep<PrismaClient>();
    client.url.findUnique.mockResolvedValue(null);
    const repo = createUrlRepository(client);

    await expect(repo.find("zzzzzz")).resolves.toBeUndefined();
  });
});
