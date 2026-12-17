import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  ScanCommand,
  DeleteCommand,
} from "@aws-sdk/lib-dynamodb";

const rawClient = new DynamoDBClient({
  region: process.env.AWS_REGION || "us-east-2",
});
const docClient = DynamoDBDocumentClient.from(rawClient);

const TABLE_NAME = process.env.TABLE_NAME || "items_retencion";

const jsonResponse = (statusCode, body) => ({
  statusCode,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const handler = async (event) => {
  const method =
    event.requestContext?.http?.method || event.httpMethod || "GET";
  const path = event.rawPath || event.path || "/";
  const parts = path.split("/").filter(Boolean); // ej: ["items", "123"]

  try {
    // POST /items -> Crear
    if (method === "POST" && parts[0] === "items" && parts.length === 1) {
      const data = event.body ? JSON.parse(event.body) : {};
      const id = data.id || crypto.randomUUID();
      const nowSeconds = Math.floor(Date.now() / 1000);

      const item = {
        id,
        name: data.name ?? "sin-nombre",
        createdAt: new Date().toISOString(),
        ttl: data.ttlSeconds ? nowSeconds + Number(data.ttlSeconds) : nowSeconds + 86400,
      };

      await docClient.send(
        new PutCommand({
          TableName: TABLE_NAME,
          Item: item,
        })
      );

      return jsonResponse(201, { item });
    }

    // GET /items -> Listar
    if (method === "GET" && parts[0] === "items" && parts.length === 1) {
      const result = await docClient.send(
        new ScanCommand({ TableName: TABLE_NAME })
      );
      return jsonResponse(200, { items: result.Items ?? [] });
    }

    // GET /items/{id} -> Leer uno
    if (method === "GET" && parts[0] === "items" && parts[1]) {
      const id = decodeURIComponent(parts[1]);
      const result = await docClient.send(
        new GetCommand({
          TableName: TABLE_NAME,
          Key: { id },
        })
      );

      if (!result.Item) {
        return jsonResponse(404, { message: "Ítem no encontrado" });
      }
      return jsonResponse(200, { item: result.Item });
    }

    // DELETE /items/{id} -> Borrar uno
    if (method === "DELETE" && parts[0] === "items" && parts[1]) {
      const id = decodeURIComponent(parts[1]);
      await docClient.send(
        new DeleteCommand({
          TableName: TABLE_NAME,
          Key: { id },
        })
      );
      return jsonResponse(200, { deleted: id });
    }

    return jsonResponse(404, { message: "Ruta no encontrada" });
  } catch (err) {
    console.error("Error en handler:", err);
    return jsonResponse(500, {
      message: "Error interno del servidor",
      error: err.message,
    });
  }
};