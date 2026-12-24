import crypto from "node:crypto";
import { fail } from "../errors.js";

const isPlainObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isValidId = (id) => typeof id === "string" && /^[A-Za-z0-9._-]{1,128}$/.test(id);
const isValidEmail = (email) => typeof email === "string" && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const isValidName = (name) => typeof name === "string" && name.trim().length > 0 && name.length <= 100;

export const validateId = (id) => {
  if (!isValidId(id)) throw fail(400, "Invalid id");
  return id;
};

export const validateEmail = (email) => {
  if (!isValidEmail(email)) throw fail(400, "Invalid email");
  return email.trim().toLowerCase();
};

const validateTtl = (ttlSeconds) => {
  if (!Number.isInteger(ttlSeconds) || ttlSeconds < 60 || ttlSeconds > 31536000) throw fail(400, "Invalid ttl");
  return Math.floor(Date.now() / 1000) + ttlSeconds;
};

export const validateCreateBody = (body) => {
  if (!isPlainObject(body)) throw fail(400, "Invalid body");

  const allowed = new Set(["id", "name", "email", "ttlSeconds"]);
  for (const key of Object.keys(body)) {
    if (!allowed.has(key)) throw fail(400, "Invalid field");
  }

  if (body.email === undefined || body.name === undefined) throw fail(400, "Missing field");

  let id = body.id;
  if (id !== undefined) {
    if (!isValidId(id)) throw fail(400, "Invalid id");
  } else {
    id = crypto.randomUUID();
  }
  if (!isValidName(body.name)) throw fail(400, "Invalid name");

  const user = {
    id,
    name: body.name.trim(),
    email: validateEmail(body.email),
    createdAt: new Date().toISOString(),
  };
  if (body.ttlSeconds !== undefined) user.ttl = validateTtl(body.ttlSeconds);
  return user;
};

export const validateUpdateBody = (body) => {
  if (!isPlainObject(body)) throw fail(400, "Invalid body");

  const allowed = new Set(["name", "email"]);
  const keys = Object.keys(body);
  if (keys.length === 0) throw fail(400, "Empty body");
  for (const key of keys) {
    if (!allowed.has(key)) throw fail(400, "Invalid field");
  }

  const updates = {};
  if (body.name !== undefined) {
    if (!isValidName(body.name)) throw fail(400, "Invalid name");
    updates.name = body.name.trim();
  }
  if (body.email !== undefined) updates.email = validateEmail(body.email);
  return updates;
};
