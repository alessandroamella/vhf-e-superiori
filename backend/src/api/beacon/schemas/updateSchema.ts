import { Schema } from "express-validator";
import createSchema from "./createSchema";

// shallow-copy each field so createSchema is NOT mutated
const updateSchema: Schema = Object.fromEntries(
  Object.entries(createSchema)
    .filter(([k]) => k !== "callsign")
    .map(([k, v]) => [k, { ...v, optional: { options: {} } }]),
);
export default updateSchema;
