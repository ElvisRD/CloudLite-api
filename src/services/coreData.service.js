import crypto from "node:crypto";
import {
  DeleteCommand,
  GetCommand,
  PutCommand,
  QueryCommand,
  ScanCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { docClient } from "../db.js";
import { fail } from "../errors.js";

const TABLE_NAME = "CoreData";
const SK_META = "META";
const DEFAULT_ENTITY = "DATA";
const RESERVED_FIELDS = new Set(["PK", "SK", "GSI1PK", "GSI1SK", "createdAt", "updatedAt"]);

const isPlainObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isValidId = (id) => typeof id === "string" && /^[A-Za-z0-9._-]{1,128}$/.test(id);
const isValidText = (value) => typeof value === "string" && value.trim().length > 0 && value.length <= 128;

const normalizePrefix = (entityType) => {
  if (!isValidText(entityType)) throw fail(400, "Invalid entityType");
  return entityType.trim().toUpperCase();
};

const validateId = (id) => {
  if (!isValidId(id)) throw fail(400, "Invalid id");
  return id;
};

const pkFor = (entityType, id) => `${normalizePrefix(entityType)}#${id}`;
const skForMeta = () => SK_META;
const gsi1PkForOwner = (ownerId) => {
  if (!isValidText(ownerId)) throw fail(400, "Invalid ownerId");
  return `OWNER#${ownerId.trim()}`;
};
const gsi1SkFor = (entityType, id) => pkFor(entityType, id);

const validateCreateBody = (body) => {
  if (!isPlainObject(body)) throw fail(400, "Invalid body");

  const { entityType = DEFAULT_ENTITY, ownerId, id = crypto.randomUUID(), ...rest } = body;
  validateId(id);
  gsi1PkForOwner(ownerId);
  const entity = normalizePrefix(entityType);

  for (const key of Object.keys(rest)) {
    if (RESERVED_FIELDS.has(key)) throw fail(400, "Invalid field");
  }

  return {
    entity,
    ownerId: ownerId.trim(),
    id,
    attributes: rest,
  };
};

const validateUpdateBody = (body) => {
  if (!isPlainObject(body)) throw fail(400, "Invalid body");

  const keys = Object.keys(body);
  if (keys.length === 0) throw fail(400, "Empty body");

  for (const key of keys) {
    if (RESERVED_FIELDS.has(key) || key === "entityType" || key === "id") {
      throw fail(400, "Invalid field");
    }
  }
  if (body.ownerId !== undefined) gsi1PkForOwner(body.ownerId);

  return body;
};

export const createData = async (body) => {
  const { entity, ownerId, id, attributes } = validateCreateBody(body);
  const now = new Date().toISOString();

  const item = {
    ...attributes,
    PK: pkFor(entity, id),
    SK: skForMeta(),
    GSI1PK: gsi1PkForOwner(ownerId),
    GSI1SK: gsi1SkFor(entity, id),
    entityType: entity,
    ownerId,
    id,
    createdAt: now,
    updatedAt: now,
  };

  await docClient.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: item,
      ConditionExpression: "attribute_not_exists(PK) AND attribute_not_exists(SK)",
    })
  );
  return item;
};

export const listData = async () => {
  const result = await docClient.send(new ScanCommand({ TableName: TABLE_NAME }));
  return result.Items ?? [];
};

export const getData = async (id, entityType = DEFAULT_ENTITY) => {
  const validId = validateId(id);
  const result = await docClient.send(
    new GetCommand({
      TableName: TABLE_NAME,
      Key: { PK: pkFor(entityType, validId), SK: skForMeta() },
    })
  );

  if (!result.Item) throw fail(404, "Not found");
  return result.Item;
};

export const queryByOwner = async (ownerId) => {
  const result = await docClient.send(
    new QueryCommand({
      TableName: TABLE_NAME,
      IndexName: "GSI1",
      KeyConditionExpression: "GSI1PK = :gsi1pk",
      ExpressionAttributeValues: { ":gsi1pk": gsi1PkForOwner(ownerId) },
    })
  );
  return result.Items ?? [];
};

export const queryByOwnerAndEntity = async (ownerId, entityType) => {
  const entity = normalizePrefix(entityType);
  const result = await docClient.send(
    new QueryCommand({
      TableName: TABLE_NAME,
      IndexName: "GSI1",
      KeyConditionExpression: "GSI1PK = :gsi1pk AND begins_with(GSI1SK, :prefix)",
      ExpressionAttributeValues: {
        ":gsi1pk": gsi1PkForOwner(ownerId),
        ":prefix": `${entity}#`,
      },
    })
  );
  return result.Items ?? [];
};

export const updateData = async (id, body, entityType = DEFAULT_ENTITY) => {
  const validId = validateId(id);
  const updates = validateUpdateBody(body);
  const key = { PK: pkFor(entityType, validId), SK: skForMeta() };

  const current = await docClient.send(new GetCommand({ TableName: TABLE_NAME, Key: key }));
  if (!current.Item) throw fail(404, "Not found");

  const names = { "#updatedAt": "updatedAt" };
  const values = { ":updatedAt": new Date().toISOString() };
  const sets = ["#updatedAt = :updatedAt"];

  for (const [attr, value] of Object.entries(updates)) {
    const name = `#${attr}`;
    const placeholder = `:${attr}`;
    names[name] = attr;
    values[placeholder] = attr === "ownerId" ? value.trim() : value;
    sets.push(`${name} = ${placeholder}`);

    if (attr === "ownerId") {
      names["#GSI1PK"] = "GSI1PK";
      values[":GSI1PK"] = gsi1PkForOwner(value);
      sets.push("#GSI1PK = :GSI1PK");
    }
  }

  const result = await docClient.send(
    new UpdateCommand({
      TableName: TABLE_NAME,
      Key: key,
      UpdateExpression: `SET ${sets.join(", ")}`,
      ConditionExpression: "attribute_exists(PK) AND attribute_exists(SK)",
      ExpressionAttributeNames: names,
      ExpressionAttributeValues: values,
      ReturnValues: "ALL_NEW",
    })
  );
  return result.Attributes;
};

export const deleteData = async (id, entityType = DEFAULT_ENTITY) => {
  const validId = validateId(id);
  const key = { PK: pkFor(entityType, validId), SK: skForMeta() };

  const existing = await docClient.send(new GetCommand({ TableName: TABLE_NAME, Key: key }));
  if (!existing.Item) throw fail(404, "Not found");

  await docClient.send(
    new DeleteCommand({
      TableName: TABLE_NAME,
      Key: key,
      ConditionExpression: "attribute_exists(PK) AND attribute_exists(SK)",
    })
  );
  return validId;
};

export default {
  createData,
  listData,
  getData,
  queryByOwner,
  queryByOwnerAndEntity,
  updateData,
  deleteData,
};
