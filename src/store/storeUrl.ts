// src/store/urlStore.ts
import { readFile, writeFile, rename, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { customAlphabet } from "nanoid";

export const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
export const CODE_LENGTH = 6; // 62^6 ≈ 56.8 billion possible codes

const DATA_FILE = process.env.DATA_FILE ?? "./data/urls.json";

// Crypto-secure generator producing 6-char codes from our base62 alphabet.
// Created once at module load; calling randomCode() returns a fresh code.
const randomCode = customAlphabet(ALPHABET, CODE_LENGTH);

interface StoreData {
  urls: Record<string, string>; // shortCode -> longUrl (the code IS the key)
}

// In-memory copy is the source of truth for reads; the file is only for
// durability across restarts, so getUrl never has to touch the disk.
const data: StoreData = { urls: {} };

// Serialize disk writes so two concurrent saves can't race on the tmp file.
let writeChain: Promise<void> = Promise.resolve();

export async function initStore(): Promise<void> {
  try {
    // Reload whatever was saved last run so existing short codes still resolve.
    const raw = await readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as StoreData;
    data.urls = parsed.urls ?? {};
  } catch (err) {
    // ENOENT just means "no file yet" (normal first run)
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
    await mkdir(dirname(DATA_FILE), { recursive: true });
  }
}

function persist(): Promise<void> {
  writeChain = writeChain.then(async () => {
    // Write to tmp, then rename over the real file. writeFile isn't atomic — a
    // crash mid-write corrupts the file. rename IS atomic on the same
    // filesystem, so readers always see a complete old or new file, never torn.
    const tmp = `${DATA_FILE}.tmp`;
    await writeFile(tmp, JSON.stringify(data), "utf8");
    await rename(tmp, DATA_FILE);
  });
  return writeChain;
}

// Used by the decode controller to tell a malformed code (400) from a
// well-formed but unknown one (404).
export function isValidCode(code: string): boolean {
  return code.length === CODE_LENGTH && [...code].every((c) => ALPHABET.includes(c));
}

export async function saveUrl(longUrl: string): Promise<string> {
  // Retry on the (very rare) collision until we land on an unused code.
  let code = randomCode();
  while (data.urls[code]) {
    code = randomCode();
  }

  data.urls[code] = longUrl;
  await persist(); // only return once it's durably on disk
  return code;
}

// Pure in-memory lookup — no disk I/O — so it stays synchronous.
export function getUrl(code: string): string | undefined {
  return data.urls[code];
}
