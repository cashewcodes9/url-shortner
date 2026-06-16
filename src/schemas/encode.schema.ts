import type { FromSchema } from "json-schema-to-ts";

const errorResponse = {
  type: "object",
  required: ["error"],
  properties: { error: { type: "string" } },
} as const;

export const encodeSchema = {
  body: {
    type: "object",
    required: ["longUrl"],
    additionalProperties: false,
    properties: { longUrl: { type: "string", minLength: 1 } },
  },
  response: {
    201: {
      type: "object",
      required: ["shortUrl"],
      properties: { shortUrl: { type: "string" } },
    },
    400: errorResponse,
  },
} as const; // `as const` is required for FromSchema to infer literal types

// the type now comes FROM the schema — change the schema, the type changes
export type EncodeReply =
  | FromSchema<(typeof encodeSchema.response)[201]>
  | FromSchema<(typeof encodeSchema.response)[400]>;
