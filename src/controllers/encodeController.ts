import type { FastifyReply, FastifyRequest } from "fastify";
import { encodeBase62 } from "../utils/base62.js";

interface EncodeBody {
    longUrl: string;
}

export const encodeController = (req: FastifyRequest<{ Body: EncodeBody }>, res: FastifyReply) => {
    const params = req.body;

    const id = saveUrl(params.longUrl);
    const shortCode = encodeBase62(id);

    //return {hello: 'encode => ' + params.longUrl};
}