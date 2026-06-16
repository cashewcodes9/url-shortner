import Fastify from "fastify";
import { apiRoutes } from "./routes/apiRoutes.js";
import { initStore } from "./store/storeUrl.js";

const app = Fastify({ logger: true });

const start = async () => {
  await initStore(); // load persisted URLs FIRST
  apiRoutes(app);
  await app.listen({ port: 3000 });
};

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
