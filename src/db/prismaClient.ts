import { PrismaClient } from "@prisma/client";

// Cache the client on globalThis so re-importing this module (e.g. across
// test files that dynamically import src/app.js) never spins up a second
// connection pool against the same process.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma: PrismaClient = globalForPrisma.prisma ?? new PrismaClient();

globalForPrisma.prisma = prisma;
