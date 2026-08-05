import { prisma } from "../../src/db/prismaClient.js";

export async function resetDb(): Promise<void> {
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE "urls" RESTART IDENTITY CASCADE`);
}
