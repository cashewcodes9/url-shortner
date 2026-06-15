// src/store/urlStore.ts
const COUNTER_START = 62 ** 5; // 916,132,832 -> first code is "100000" (6 chars)

const urls = new Map<number, string>();
let counter = COUNTER_START;

export const FIRST_ID = COUNTER_START;

export function saveUrl(longUrl: string): number {
  const id = counter;
  urls.set(id, longUrl);
  counter += 1;
  return id;
}

export function getUrl(id: number): string | undefined {
  return urls.get(id);
}