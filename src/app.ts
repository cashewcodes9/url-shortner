import Fastify, { type FastifyInstance, type FastifyServerOptions, } from "fastify";
import { apiRoutes } from "./routes/apiRoutes.js";
import { initStore } from "./services/storeUrl.js";
import ajv from "ajv";

export async function buildApp(opts: FastifyServerOptions = {}): Promise<FastifyInstance> {
  const app = Fastify({
    ...opts, 
    ajv: { customOptions: { removeAdditional: false } }
  }
);
  await initStore();
  apiRoutes(app);
  return app;
}
