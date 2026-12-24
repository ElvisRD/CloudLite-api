import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const fail = (status, message) => new HttpError(status, message);

const atPath = (value, path) => path.reduce((v, key) => (v == null ? undefined : v[key]), value);

const messageFor = (issue, input) => {
  if (issue.code === "unrecognized_keys") return "Invalid field";
  if (issue.path.length === 0 && issue.code === "invalid_type") return "Invalid body";
  if (issue.code === "invalid_type" && atPath(input, issue.path) === undefined) return "Missing field";
  return issue.message;
};

export const parseOrFail = (schema, value) => {
  try {
    return schema.parse(value);
  } catch (err) {
    if (err instanceof ZodError) throw fail(400, messageFor(err.issues[0], value));
    throw err;
  }
};
