// src/index.ts
import { buildApp } from "./app.js";

const start = async () => {
  const app = await buildApp({ logger: true });
  await app.listen({ port: 3000 });
};

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
