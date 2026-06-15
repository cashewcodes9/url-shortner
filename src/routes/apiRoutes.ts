import type { FastifyInstance } from "fastify";
import { encodeController } from "../controllers/encodeController.js";
import { decodeController } from "../controllers/decodeController.js";

export const apiRoutes = (app: FastifyInstance) => {
    
    app.get<{Params: {longUrl: String}}>('/encode/:longUrl', {handler: encodeController});
    app.get<{Params: {shortUrl: String}}>('/decode/:shortUrl', {handler: decodeController});
    
};