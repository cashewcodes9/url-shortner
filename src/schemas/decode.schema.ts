import type { FromSchema } from "json-schema-to-ts";
import { CODE_LENGTH } from "../services/helpers.js";

const codePattern = `^[0-9A-Za-z]{${CODE_LENGTH}}$`;

// If you already defined this in the same file for the encode schema,
// reuse that one instead of redeclaring it.
const errorResponse = {
  type: "object",
  required: ["error"],
  properties: { error: { type: "string" } },
} as const;

export const decodeSchema = {
  params: {
    type: "object",
    required: ["shortUrl"],
    properties: {
      shortUrl: { type: "string", pattern: codePattern },
    },
  },
  response: {
    200: {
      type: "object",
      required: ["longUrl"],
      properties: {
        longUrl: { type: "string" },
      },
    },
    404: errorResponse,
  },
} as const;

export type DecodeReply =
  | FromSchema<(typeof decodeSchema.response)[200]>
  | FromSchema<(typeof decodeSchema.response)[404]>;
