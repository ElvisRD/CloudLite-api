import { fail } from "../errors.js";

export const notFound = (req, res, next) => {
  next(fail(404, "Not found"));
};

export const errorHandler = (err, req, res, next) => {
  if (err?.type === "entity.parse.failed" || (err instanceof SyntaxError && "body" in err)) {
    return res.status(400).json({ error: { code: 400, message: "Invalid JSON" } });
  }
  if (err?.type === "entity.too.large") {
    return res.status(413).json({ error: { code: 413, message: "Payload too large" } });
  }
  if (err?.name === "ConditionalCheckFailedException") {
    return res.status(409).json({ error: { code: 409, message: "Already exists" } });
  }
  const status = Number.isInteger(err?.status) ? err.status : 500;
  const message = status === 500 ? "Internal error" : (err.message || "Error");
  if (status === 500) console.error("Unhandled error:", err?.message || err);
  return res.status(status).json({ error: { code: status, message } });
};
