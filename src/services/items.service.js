import crypto from "node:crypto";
import { DeleteCommand, GetCommand, PutCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";
import { docClient, TABLE_NAME } from "../db.js";
import { fail } from "../errors.js";

const isPlainObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isValidId = (id) => typeof id === "string" && /^[A-Za-z0-9._-]{1,128}$/.test(id);

export const validateId = (id) => {
  if (!isValidId(id)) throw fail(400, "Invalid id");
  return id;
};

export const validateCreateBody = (body) => {
  if (body === undefined) body = {};
  if (!isPlainObject(body)) throw fail(400, "Invalid body");

  const allowed = new Set(["id", "name", "ttlSeconds"]);
  for (const key of Object.keys(body)) {
    if (!allowed.has(key)) throw fail(400, "Invalid field");
  }

  let id = body.id;
  if (id !== undefined) {
    if (typeof id !== "string" || !isValidId(id)) throw fail(400, "Invalid id");
  } else {
    id = crypto.randomUUID();
  }

  let name = body.name;
  if (name !== undefined) {
    if (typeof name !== "string" || name.trim().length === 0 || name.length > 100) throw fail(400, "Invalid name");
    name = name.trim();
  } else {
    name = "sin-nombre";
  }

  const now = Math.floor(Date.now() / 1000);
  let ttl;
  if (body.ttlSeconds !== undefined) {
    if (!Number.isInteger(body.ttlSeconds) || body.ttlSeconds < 60 || body.ttlSeconds > 31536000) throw fail(400, "Invalid ttl");
    ttl = now + body.ttlSeconds;
  } else {
    ttl = now + 86400;
  }

  return { id, name, createdAt: new Date().toISOString(), ttl };
};

export const createItem = async (data) => {
  const item = validateCreateBody(data);
  const existing = await docClient.send(new GetCommand({ TableName: TABLE_NAME, Key: { id: item.id } }));
  if (existing.Item) throw fail(409, "Already exists");
  await docClient.send(new PutCommand({ TableName: TABLE_NAME, Item: item, ConditionExpression: "attribute_not_exists(id)" }));
  return item;
};

export const listItems = async () => {
  const result = await docClient.send(new ScanCommand({ TableName: TABLE_NAME }));
  return result.Items ?? [];
};

export const getItem = async (id) => {
  const validId = validateId(id);
  const result = await docClient.send(new GetCommand({ TableName: TABLE_NAME, Key: { id: validId } }));
  if (!result.Item) throw fail(404, "Not found");
  return result.Item;
};

export const deleteItem = async (id) => {
  const validId = validateId(id);
  const existing = await docClient.send(new GetCommand({ TableName: TABLE_NAME, Key: { id: validId } }));
  if (!existing.Item) throw fail(404, "Not found");
  await docClient.send(new DeleteCommand({ TableName: TABLE_NAME, Key: { id: validId } }));
  return validId;
};
