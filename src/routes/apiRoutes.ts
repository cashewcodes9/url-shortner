import type { FastifyInstance } from "fastify";
import { encodeController } from "../controllers/encodeController.js";
import { decodeController } from "../controllers/decodeController.js";
import { encodeSchema } from "../schemas/encode.schema.js";
import { decodeSchema } from "../schemas/decode.schema.js";

export const apiRoutes = (app: FastifyInstance) => {
  app.post("/encode", { schema: encodeSchema, handler: encodeController });
  app.get("/decode/:shortUrl", { schema: decodeSchema, handler: decodeController });
};
