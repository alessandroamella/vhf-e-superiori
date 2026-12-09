import { describe, expect, it } from "vitest";
import { location } from "../src/api/location";

describe("maidenhead", () => {
  it("lat/lon -> locator (Bologna is JN54QL)", () => {
    expect(location.calculateQth(44.4949, 11.3426)?.toUpperCase()).toMatch(
      /^JN54QL/,
    );
  });

  it("locator -> lat/lon is inside the square", () => {
    const ll = location.calculateLatLon("JN54QL");
    expect(ll).not.toBeNull();
    const [lat, lon] = ll!;
    expect(lat).toBeGreaterThan(44.45);
    expect(lat).toBeLessThan(44.5);
    expect(lon).toBeGreaterThan(11.33);
    expect(lon).toBeLessThan(11.42);
  });

  it("rejects garbage", () => {
    expect(location.calculateLatLon("ZZZZZZ")).toBeNull();
  });
});
