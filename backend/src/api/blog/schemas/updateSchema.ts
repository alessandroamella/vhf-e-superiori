import { Schema } from "express-validator";
import createSchema from "./createSchema";

// Same validation/sanitisation as create, but every field is optional.
const updateSchema: Schema = Object.fromEntries(
  Object.entries(createSchema).map(([key, value]) => [
    key,
    { ...value, optional: { options: {} } },
  ]),
);

export default updateSchema;
