import crypto from "node:crypto";
import { z } from "zod";
import { idSchema, idParamsSchema, textSchema } from "./common.schema.js";

export const DEFAULT_ENTITY = "DATA";
const RESERVED_FIELDS = new Set(["PK", "SK", "GSI1PK", "GSI1SK", "createdAt", "updatedAt"]);

export const entityTypeSchema = textSchema("Invalid entityType").transform((v) => v.trim().toUpperCase());
export const ownerIdSchema = textSchema("Invalid ownerId").transform((v) => v.trim());
export const entityTypeQuerySchema = z.object({ entityType: entityTypeSchema.optional() });
export { idParamsSchema };

const withoutReserved = (schema, forbidden = []) =>
  schema.superRefine((value, ctx) => {
    for (const key of Object.keys(value)) {
      if (RESERVED_FIELDS.has(key) || forbidden.includes(key)) {
        ctx.addIssue({ code: "custom", message: "Invalid field", path: [key] });
      }
    }
  });

export const createDataSchema = withoutReserved(
  z.looseObject({
    id: idSchema.default(() => crypto.randomUUID()),
    entityType: entityTypeSchema.default(DEFAULT_ENTITY),
    ownerId: ownerIdSchema,
  })
).transform(({ entityType, ownerId, id, ...attributes }) => ({
  entity: entityType,
  ownerId,
  id,
  attributes,
}));

export const updateDataSchema = withoutReserved(
  z.looseObject({ ownerId: ownerIdSchema.optional() }),
  ["entityType", "id"]
).refine((v) => Object.keys(v).length > 0, "Empty body");
