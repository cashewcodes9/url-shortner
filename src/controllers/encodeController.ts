import type { FastifyReply, FastifyRequest } from "fastify";
import { saveUrl } from "../utils/storeUrl.js";

interface EncodeBody {
  longUrl?: string;
}

export const encodeController = async (
  req: FastifyRequest<{ Body: EncodeBody }>,
  res: FastifyReply
) => {
  const { longUrl } = req.body ?? {};

  if (!longUrl || longUrl.trim() === "") {
    return res.code(400).send({ error: "The 'longUrl' field is required." });
  }

  let parsed: URL;
  try {
    parsed = new URL(longUrl);
  } catch {
    return res.code(400).send({ error: "The 'longUrl' field is not a valid URL." });
  }

  const shortCode = await saveUrl(parsed.toString());

  return res.code(201).send({
    shortCode,
    shortUrl: `${req.protocol}://${req.host}/${shortCode}`,
  });
};