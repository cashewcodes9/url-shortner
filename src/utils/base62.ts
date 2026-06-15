const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const BASE = ALPHABET.length; // 62

export function encodeBase62(num: number): string {
  if (!Number.isInteger(num) || num < 0) {
    throw new Error("encodeBase62 expects a non-negative integer");
  }
    if (num === 0) return ALPHABET.charAt(0);

  let encoded = "";
  while (num > 0) {
    encoded = ALPHABET.charAt(num % BASE) + encoded;
    num = Math.floor(num / BASE);
  }
  return encoded;
}

export function decodeBase62(code: string): number {
  let num = 0;
  for (const char of code) {
    const value = ALPHABET.indexOf(char);
    if (value === -1) {
      throw new Error(`Invalid base62 character: "${char}"`);
    }
    num = num * BASE + value;
  }
  return num;
}