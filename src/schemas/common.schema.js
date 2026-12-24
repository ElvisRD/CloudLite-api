import { z } from "zod";

export const idSchema = z.string({ error: "Invalid id" }).regex(/^[A-Za-z0-9._-]{1,128}$/, "Invalid id");

export const textSchema = (message, max = 128) =>
  z.string({ error: message }).max(max, message).refine((v) => v.trim().length > 0, message);

export const idParamsSchema = z.object({ id: idSchema });
