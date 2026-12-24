import crypto from "node:crypto";
import { z } from "zod";
import { idSchema } from "./common.schema.js";

export const emailSchema = z
  .string({ error: "Invalid email" })
  .max(254, "Invalid email")
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Invalid email")
  .transform((v) => v.trim().toLowerCase());

export const nameSchema = z
  .string({ error: "Invalid name" })
  .max(100, "Invalid name")
  .refine((v) => v.trim().length > 0, "Invalid name")
  .transform((v) => v.trim());

export const ttlSecondsSchema = z
  .number({ error: "Invalid ttl" })
  .int("Invalid ttl")
  .min(60, "Invalid ttl")
  .max(31536000, "Invalid ttl");

export const emailParamsSchema = z.object({ email: emailSchema });

export const createUserSchema = z
  .strictObject(
    {
      id: idSchema.default(() => crypto.randomUUID()),
      name: nameSchema,
      email: emailSchema,
      ttlSeconds: ttlSecondsSchema.optional(),
    },
    { error: "Invalid body" }
  )
  .transform(({ ttlSeconds: ttl, ...user }) => ({
    ...user,
    createdAt: new Date().toISOString(),
    ...(ttl !== undefined ? { ttl: Math.floor(Date.now() / 1000) + ttl } : {}),
  }));

export const updateUserSchema = z
  .strictObject({ name: nameSchema.optional(), email: emailSchema.optional() }, { error: "Invalid body" })
  .refine((v) => Object.keys(v).length > 0, "Empty body");
