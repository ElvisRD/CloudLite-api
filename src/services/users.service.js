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
import {
  validateCreateBody,
  validateEmail,
  validateId,
  validateUpdateBody,
} from "../validators/users.validator.js";

const pkFor = (id) => `USER#${id}`;
const SK = "PROFILE";

const toItem = (user) => ({ PK: pkFor(user.id), SK, ...user });

const findByEmail = async (email) => {
  const result = await docClient.send(
    new QueryCommand({
      TableName: "Users",
      IndexName: "GSI1",
      KeyConditionExpression: "email = :email",
      ExpressionAttributeValues: { ":email": email },
      Limit: 1,
      Select: "COUNT",
    })
  );
  return (result.Count ?? 0) > 0;
};

export const createUser = async (data) => {
  const user = toItem(validateCreateBody(data));
  const existing = await docClient.send(new GetCommand({ TableName: "Users", Key: { PK: user.PK, SK: user.SK } }));

  if (existing.Item) throw fail(409, "Already exists");

  if (await findByEmail(user.email)) throw fail(409, "Email already exists");

  await docClient.send(
    new PutCommand({
      TableName: "Users",
      Item: user,
      ConditionExpression: "attribute_not_exists(PK) AND attribute_not_exists(SK)",
    })
  );
  return user;
};

export const listUsers = async () => {
  const result = await docClient.send(new ScanCommand({ TableName: "Users" }));
  return result.Items ?? [];
};

export const getUser = async (id) => {
  const validId = validateId(id);
  const result = await docClient.send(new GetCommand({ TableName: "Users", Key: { PK: pkFor(validId), SK } }));

  if (!result.Item) throw fail(404, "Not found");
  return result.Item;
};

export const findUsersByEmail = async (email) => {
  const validEmail = validateEmail(email);
  const result = await docClient.send(
    new QueryCommand({
      TableName: "Users",
      IndexName: "GSI1",
      KeyConditionExpression: "email = :email",
      ExpressionAttributeValues: { ":email": validEmail },
    })
  );
  return result.Items ?? [];
};

export const updateUser = async (id, data) => {
  const validId = validateId(id);
  const updates = validateUpdateBody(data);

  const current = await docClient.send(new GetCommand({ TableName: "Users", Key: { PK: pkFor(validId), SK } }));

  if (!current.Item) throw fail(404, "Not found");
  
  if (updates.email && updates.email !== current.Item.email && (await findByEmail(updates.email))) {
    throw fail(409, "Email already exists");
  }

  const sets = [];
  const names = {};
  const values = {};
  for (const [key, value] of Object.entries(updates)) {
    names[`#${key}`] = key;
    values[`:${key}`] = value;
    sets.push(`#${key} = :${key}`);
  }

  const result = await docClient.send(
    new UpdateCommand({
      TableName: "Users",
      Key: { PK: pkFor(validId), SK },
      UpdateExpression: `SET ${sets.join(", ")}`,
      ConditionExpression: "attribute_exists(PK) AND attribute_exists(SK)",
      ExpressionAttributeNames: names,
      ExpressionAttributeValues: values,
      ReturnValues: "ALL_NEW",
    })
  );
  return result.Attributes;
};

export const deleteUser = async (id) => {
  const validId = validateId(id);
  const existing = await docClient.send(new GetCommand({ TableName: "Users", Key: { PK: pkFor(validId), SK } }));

  if (!existing.Item) throw fail(404, "Not found");
  
  await docClient.send(new DeleteCommand({ TableName: "Users", Key: { PK: pkFor(validId), SK } }));
  return validId;
};
