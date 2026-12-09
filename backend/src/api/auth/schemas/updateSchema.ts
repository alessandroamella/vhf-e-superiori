import { Schema } from "express-validator";
import createSchema from "./createSchema";

// shallow-copy each field so createSchema is NOT mutated
const updateSchema: Schema = Object.fromEntries(
  Object.entries(createSchema).map(([k, v]) => [
    k,
    { ...v, optional: { options: {} } },
  ]),
);
updateSchema.isAdmin = {
  isBoolean: { options: [] },
  optional: true,
  toBoolean: true,
  errorMessage: "isAdmin must be a boolean",
};
updateSchema.isVerified = {
  isBoolean: { options: [] },
  optional: true,
  toBoolean: true,
  errorMessage: "isVerified must be a boolean",
};
export default updateSchema;
