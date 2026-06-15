import type { FastifyReply, FastifyRequest } from "fastify";

export const decodeController = (req: FastifyRequest<{Params: {shortUrl: String}}>, res: FastifyReply) => {
    const params = req.params;
    return {hello: 'decode ' + params.shortUrl};
}