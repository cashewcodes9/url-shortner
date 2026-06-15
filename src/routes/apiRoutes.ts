import type { FastifyInstance } from "fastify";
import { encodeController } from "../controllers/encodeController.js";
import { decodeController } from "../controllers/decodeController.js";

export const apiRoutes = (app: FastifyInstance) => {
    
    app.post('/encode', encodeController);
    app.get<{Params: {shortUrl: String}}>('/decode/:shortUrl', {handler: decodeController});
    
};