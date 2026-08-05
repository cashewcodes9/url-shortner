import { Prisma, type PrismaClient } from "@prisma/client";
import { customAlphabet } from "nanoid";
import { ALPHABET, CODE_LENGTH } from "../services/helpers.js";
import { prisma } from "../db/prismaClient.js";

const randomCode = customAlphabet(ALPHABET, CODE_LENGTH);

// 62^6 ≈ 56.8 billion possible codes at defaults — collisions are rare, but
// under concurrent writers the DB unique constraint (not app logic) must be
// the source of truth, so we retry on a real constraint violation instead of
// checking existence first.
const MAX_INSERT_ATTEMPTS = 5;

export interface UrlRepository {
  save(longUrl: string): Promise<string>;
  find(code: string): Promise<string | undefined>;
}

export function createUrlRepository(client: PrismaClient): UrlRepository {
  return {
    async save(longUrl: string): Promise<string> {
      for (let attempt = 0; attempt < MAX_INSERT_ATTEMPTS; attempt++) {
        const code = randomCode();
        try {
          await client.url.create({ data: { code, longUrl } });
          return code;
        } catch (err) {
          if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
            continue; // code already taken — try again with a fresh one
          }
          throw err;
        }
      }
      throw new Error(`Could not generate a unique short code after ${MAX_INSERT_ATTEMPTS} attempts`);
    },

    async find(code: string): Promise<string | undefined> {
      const row = await client.url.findUnique({ where: { code } });
      return row?.longUrl;
    },
  };
}

// Production/controller entry point — same import ergonomics as the old
// storeUrl.ts (`urlRepository.save(...)` / `urlRepository.find(...)`).
export const urlRepository = createUrlRepository(prisma);
