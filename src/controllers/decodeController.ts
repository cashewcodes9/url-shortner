import type { FastifyReply, FastifyRequest } from "fastify";
import { getUrl, isValidCode } from "../store/storeUrl.js";

interface DecodeParams {
  shortUrl: string;
}

export const decodeController = async (
  req: FastifyRequest<{ Params: DecodeParams }>,
  res: FastifyReply,
) => {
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
