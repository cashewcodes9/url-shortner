import type { FastifyInstance } from "fastify";
import { encodeController } from "../controllers/encodeController.js";
import { decodeController } from "../controllers/decodeController.js";

export const apiRoutes = (app: FastifyInstance) => {
    
    app.post('/encode', encodeController);
    app.post('/decode', decodeController);
    
};