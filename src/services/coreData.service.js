import {
  DeleteCommand,
  GetCommand,
  PutCommand,
  QueryCommand,
  ScanCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { docClient } from "../db.js";
import { fail, parseOrFail } from "../errors.js";
import {
  DEFAULT_ENTITY,
  createDataSchema,
  entityTypeSchema,
  ownerIdSchema,
  updateDataSchema,
} from "../schemas/coreData.schema.js";
import { idSchema } from "../schemas/common.schema.js";

const TABLE_NAME = "CoreData";
const SK_META = "META";

const pkFor = (entityType, id) => `${entityType}#${id}`;
const skForMeta = () => SK_META;
const gsi1PkForOwner = (ownerId) => `OWNER#${ownerId}`;
const gsi1SkFor = (entityType, id) => pkFor(entityType, id);

export const createData = async (body) => {
  const { entity, ownerId, id, attributes } = parseOrFail(createDataSchema, body);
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
  const validId = parseOrFail(idSchema, id);
  const entity = parseOrFail(entityTypeSchema, entityType);
  const result = await docClient.send(
    new GetCommand({
      TableName: TABLE_NAME,
      Key: { PK: pkFor(entity, validId), SK: skForMeta() },
    })
  );

  if (!result.Item) throw fail(404, "Not found");
  return result.Item;
};

export const queryByOwner = async (ownerId) => {
  const owner = parseOrFail(ownerIdSchema, ownerId);
  const result = await docClient.send(
    new QueryCommand({
      TableName: TABLE_NAME,
      IndexName: "GSI1",
      KeyConditionExpression: "GSI1PK = :gsi1pk",
      ExpressionAttributeValues: { ":gsi1pk": gsi1PkForOwner(owner) },
    })
  );
  return result.Items ?? [];
};

export const queryByOwnerAndEntity = async (ownerId, entityType) => {
  const owner = parseOrFail(ownerIdSchema, ownerId);
  const entity = parseOrFail(entityTypeSchema, entityType);
  const result = await docClient.send(
    new QueryCommand({
      TableName: TABLE_NAME,
      IndexName: "GSI1",
      KeyConditionExpression: "GSI1PK = :gsi1pk AND begins_with(GSI1SK, :prefix)",
      ExpressionAttributeValues: {
        ":gsi1pk": gsi1PkForOwner(owner),
        ":prefix": `${entity}#`,
      },
    })
  );
  return result.Items ?? [];
};

export const updateData = async (id, body, entityType = DEFAULT_ENTITY) => {
  const validId = parseOrFail(idSchema, id);
  const entity = parseOrFail(entityTypeSchema, entityType);
  const updates = parseOrFail(updateDataSchema, body);
  const key = { PK: pkFor(entity, validId), SK: skForMeta() };

  const current = await docClient.send(new GetCommand({ TableName: TABLE_NAME, Key: key }));
  if (!current.Item) throw fail(404, "Not found");

  const names = { "#updatedAt": "updatedAt" };
  const values = { ":updatedAt": new Date().toISOString() };
  const sets = ["#updatedAt = :updatedAt"];

  for (const [attr, value] of Object.entries(updates)) {
    const name = `#${attr}`;
    const placeholder = `:${attr}`;
    names[name] = attr;
    values[placeholder] = value;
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
  const validId = parseOrFail(idSchema, id);
  const entity = parseOrFail(entityTypeSchema, entityType);
  const key = { PK: pkFor(entity, validId), SK: skForMeta() };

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
