import Fastify, { type FastifyInstance, type FastifyServerOptions } from "fastify";
import { apiRoutes } from "./routes/apiRoutes.js";
import { prisma } from "./db/prismaClient.js";

export async function buildApp(opts: FastifyServerOptions = {}): Promise<FastifyInstance> {
  const app = Fastify({
    ...opts,
    ajv: { customOptions: { removeAdditional: false } },
  });

  await prisma.$connect(); // fail fast on startup instead of surfacing on first request

  app.addHook("onClose", async () => {
    await prisma.$disconnect();
  });

  apiRoutes(app);
  return app;
}
