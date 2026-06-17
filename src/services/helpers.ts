export const ALPHABET =
  process.env.ALPHABET ?? "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
export const CODE_LENGTH = parseInt(process.env.CODE_LENGTH ?? "6"); // 62^6 ≈ 56.8 billion possible codes

// Used by the decode controller to tell a malformed code (400) from a
// well-formed but unknown one (404).
export function isValidCode(code: string): boolean {
  return code.length === CODE_LENGTH && [...code].every((c) => ALPHABET.includes(c));
}
