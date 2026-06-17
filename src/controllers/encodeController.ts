import type { FastifyReply, FastifyRequest, RouteHandler } from "fastify";
import { saveUrl } from "../services/storeUrl.js";
import type { EncodeReply } from "../schemas/encode.schema.js";

interface EncodeBody {
  longUrl?: string;
}

export const encodeController: RouteHandler<{
  Body: EncodeBody;
  Reply: EncodeReply;
}> = async (req, res) => {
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
    shortUrl: `${req.protocol}://${req.host}/${shortCode}`,
  });
};
