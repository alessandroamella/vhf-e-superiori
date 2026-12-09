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
