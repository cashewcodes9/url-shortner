import type { FastifyReply, FastifyRequest } from "fastify";

export const encodeController = (req: FastifyRequest<{Params: {longUrl: String}}>, res: FastifyReply) => {
    const params = req.params;
    return {hello: 'encode => ' + params.longUrl};
}