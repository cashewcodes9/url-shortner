import Fastify from 'fastify';
import { apiRoutes } from './routes/apiRoutes.js';
import { initStore } from './utils/storeUrl.js';

const app = Fastify();

const start = async () => {
  await initStore();   // load persisted URLs FIRST
  await apiRoutes(app);
  await app.listen({ port: 3000 });
};

start().catch((err) => {
  console.error(err);
  process.exit(1);
});