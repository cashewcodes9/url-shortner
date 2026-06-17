import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { readFile, rm } from "node:fs/promises";

// Point the store at a throwaway file BEFORE importing it.
const DATA_FILE = join(tmpdir(), `urls-unit-${randomUUID()}.json`);
process.env.DATA_FILE = DATA_FILE;

const { initStore, saveUrl, getUrl } = await import("../../src/services/storeUrl.js");

interface StoreData {
  urls: Record<string, string>;
}

beforeAll(async () => {
  await initStore(); // first run: no file yet, store starts empty
});

afterAll(async () => {
  await rm(DATA_FILE, { force: true });
});

const SIX_BASE62 = /^[0-9A-Za-z]{6}$/;

describe("storeUrl", () => {
  it("returns a six character base62 code when saving a URL", async () => {
    const code = await saveUrl("https://example.com/one");
    expect(code).toMatch(SIX_BASE62);
  });

  it("retrieves the original URL for a code it issued", async () => {
    const url = "https://example.com/two";
    const code = await saveUrl(url);
    expect(getUrl(code)).toBe(url);
  });

  it("returns undefined for a code that was never issued", () => {
    expect(getUrl("zzzzzz")).toBeUndefined();
  });

  it("issues a unique code for every URL", async () => {
    const codes = await Promise.all(
      Array.from({ length: 100 }, (_, i) => saveUrl(`https://example.com/n/${i}`)),
    );
    expect(new Set(codes).size).toBe(codes.length);
  });

  it("persists saved URLs to disk so they survive a reload", async () => {
    const url = "https://example.com/persisted";
    const code = await saveUrl(url);

    // the mapping is written to the data file
    const onDisk = JSON.parse(await readFile(DATA_FILE, "utf8")) as unknown as StoreData;
    expect(onDisk.urls[code]).toBe(url);

    // and a fresh load still resolves it
    await initStore();
    expect(getUrl(code)).toBe(url);
  });
});
