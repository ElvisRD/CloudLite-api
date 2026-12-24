import { parseOrFail } from "../errors.js";

export const validate = (schemas) => (req, res, next) => {
  try {
    for (const [target, schema] of Object.entries(schemas)) {
      req[target] = parseOrFail(schema, req[target]);
    }
    next();
  } catch (err) {
    next(err);
  }
};
