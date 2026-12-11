import { checkSchema, validationResult } from "express-validator";
import { describe, expect, it } from "vitest";
import authCreate from "../src/api/auth/schemas/createSchema";
import authUpdate from "../src/api/auth/schemas/updateSchema";
import beaconCreate from "../src/api/beacon/schemas/createSchema";
import beaconUpdate from "../src/api/beacon/schemas/updateSchema";
import eventCreate from "../src/api/event/schemas/createSchema";
import eventUpdate from "../src/api/event/schemas/updateSchema";

describe("update schemas don't mutate create schemas", () => {
  it.each([
    ["auth", authCreate, authUpdate, "callsign"],
    ["event", eventCreate, eventUpdate, "name"],
    ["beacon", beaconCreate, beaconUpdate, "frequency"],
  ])("%s", (_name, create, update, requiredKey) => {
    expect(update[requiredKey]?.optional).toBeTruthy();
    expect(create[requiredKey]?.optional).toBeFalsy();
  });

  it("auth create doesn't accept isAdmin/isVerified", () => {
    expect(authCreate.isAdmin).toBeUndefined();
    expect(authCreate.isVerified).toBeUndefined();
    expect(authUpdate.isAdmin).toBeDefined();
  });

  it("beacon update has no callsign", () => {
    expect(beaconUpdate.callsign).toBeUndefined();
    expect(beaconCreate.callsign).toBeDefined();
  });
});

describe("event frequenciesMhz validation", () => {
  const base = {
    name: "Test",
    date: "2027-01-31T10:00:00.000Z",
    joinStart: "2027-01-01T10:00:00.000Z",
    joinDeadline: "2027-01-30T10:00:00.000Z",
  };
  const errorsFor = async (body: Record<string, unknown>) => {
    const req = { body };
    for (const chain of checkSchema(eventCreate)) await chain.run(req);
    return validationResult(req)
      .array()
      .map((e) => ("path" in e ? e.path : ""));
  };

  it("accepts one or more positive frequencies and casts them", async () => {
    const body = { ...base, frequenciesMhz: ["50", 1296] };
    expect(await errorsFor(body)).toEqual([]);
    expect(body.frequenciesMhz).toEqual([50, 1296]);
  });

  it("rejects missing, empty or invalid frequencies on create", async () => {
    expect(await errorsFor({ ...base })).toContain("frequenciesMhz");
    expect(await errorsFor({ ...base, frequenciesMhz: [] })).toContain(
      "frequenciesMhz",
    );
    expect(await errorsFor({ ...base, frequenciesMhz: [-5] })).toContain(
      "frequenciesMhz[0]",
    );
  });
});
