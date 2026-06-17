import type { FastifyReply, FastifyRequest, RouteHandler } from "fastify";
import { getUrl } from "../services/storeUrl.js";
import type { DecodeReply } from "../schemas/decode.schema.js";
import { isValidCode } from "../services/helpers.js";

interface DecodeParams {
  shortUrl: string;
}

export const decodeController: RouteHandler<{
  Params: DecodeParams;
  Reply: DecodeReply;
}> = async (req, res) => {
  const { shortUrl } = req.params;

  if (!isValidCode(shortUrl)) {
    return res.code(400).send({ error: "Malformed short code." });
  }

  const longUrl = getUrl(shortUrl);

  if (!longUrl) {
    return res.code(404).send({ error: "Short code was never issued." });
  }

  return res.code(200).send({ longUrl });
};
