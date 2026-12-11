import { describe, expect, it } from "vitest";
import {
  assignQsoFrequency,
  bandFromFrequency,
  bandLabel,
  resolveEventBand,
} from "../src/utils/bands";
import { odxByFrequency } from "../src/utils/distance";

describe("bandFromFrequency", () => {
  it("classifies by 30/300/3000 MHz boundaries", () => {
    expect(bandFromFrequency(14.2)).toBe("HF");
    expect(bandFromFrequency(29.999)).toBe("HF");
    expect(bandFromFrequency(30)).toBe("VHF");
    expect(bandFromFrequency(50)).toBe("VHF");
    expect(bandFromFrequency(144)).toBe("VHF");
    expect(bandFromFrequency(432)).toBe("UHF");
    expect(bandFromFrequency(1296)).toBe("UHF");
    expect(bandFromFrequency(3000)).toBe("SHF");
    expect(bandFromFrequency(10368)).toBe("SHF");
  });
});

describe("bandLabel", () => {
  it("maps common frequencies to IARU names", () => {
    expect(bandLabel(50)).toBe("6m");
    expect(bandLabel(70.2)).toBe("4m");
    expect(bandLabel(144)).toBe("2m");
    expect(bandLabel(145.5)).toBe("2m");
    expect(bandLabel(432)).toBe("70cm");
    expect(bandLabel(1296)).toBe("23cm");
    expect(bandLabel(2320)).toBe("13cm");
    expect(bandLabel(10368)).toBe("3cm");
  });

  it("falls back to MHz outside known bands", () => {
    expect(bandLabel(100)).toBe("100 MHz");
    expect(bandLabel(123.4567)).toBe("123.457 MHz");
  });
});

describe("odxByFrequency", () => {
  const q = (id: string, toLon: number) => ({
    _id: id,
    callsign: `TO${id}`,
    fromStationCallsignOverride: "IU4JJJ",
    fromStationLat: 44,
    fromStationLon: 11,
    toStationLat: 44,
    toStationLon: toLon,
  });

  it("groups by IARU band, sorts by frequency, unassigned last", () => {
    const res = odxByFrequency([
      { frequencyMhz: 432, qsos: [q("a", 12)] },
      { frequencyMhz: null, qsos: [q("b", 13)] },
      { frequencyMhz: 144.3, qsos: [q("c", 14)] },
      { frequencyMhz: 144, qsos: [q("d", 15)] },
      { frequencyMhz: 1296, qsos: [] },
    ]);
    expect(res.map((b) => b.label)).toEqual(["2m", "70cm", null]);
    expect(res[0].frequencyMhz).toBe(144);
    expect(res[0].band).toBe("VHF");
    expect(res[0].qsoCount).toBe(2);
    expect(res[0].entries[0].toCallsign).toBe("TOd");
    expect(res[2].frequencyMhz).toBeNull();
  });
});

describe("resolveEventBand", () => {
  it("derives the class from the frequencies", () => {
    expect(resolveEventBand("x", [144])).toBe("VHF");
    expect(resolveEventBand("x", [1296, 50])).toBe("VHF/UHF");
    expect(resolveEventBand("legacy", [])).toBe("legacy");
    expect(resolveEventBand("legacy", undefined)).toBe("legacy");
  });
});

describe("assignQsoFrequency", () => {
  it("single-frequency events take everything", () => {
    expect(assignQsoFrequency([144], { band: "VHF/UHF" })).toBe(144);
  });

  it("no frequencies -> null", () => {
    expect(assignQsoFrequency([], { band: "2M" })).toBeNull();
    expect(assignQsoFrequency(undefined, { band: "2M" })).toBeNull();
  });

  it("dual-band: numeric frequency in MHz / kHz / Hz", () => {
    expect(assignQsoFrequency([50, 1296], { frequency: 50.25 })).toBe(50);
    expect(assignQsoFrequency([50, 1296], { frequency: 1296280 })).toBe(1296);
    expect(assignQsoFrequency([144, 1296], { band: "144285" })).toBe(144);
    expect(assignQsoFrequency([50, 1296], { band: "50250" })).toBe(50);
  });

  it("dual-band: band text", () => {
    expect(assignQsoFrequency([50, 1296], { band: "6M" })).toBe(50);
    expect(assignQsoFrequency([50, 1296], { band: "6 MT" })).toBe(50);
    expect(assignQsoFrequency([50, 1296], { band: "23cm" })).toBe(1296);
    expect(assignQsoFrequency([144, 1296], { band: "2MT" })).toBe(144);
    expect(assignQsoFrequency([50, 1296], { band: "VHF" })).toBe(50);
    expect(assignQsoFrequency([50, 1296], { band: "UHF" })).toBe(1296);
  });

  it("dual-band: ambiguous -> null", () => {
    expect(assignQsoFrequency([50, 1296], { band: "VHF/UHF" })).toBeNull();
    expect(assignQsoFrequency([50, 144], { band: "VHF" })).toBeNull();
    expect(assignQsoFrequency([50, 1296], { band: "70CM" })).toBeNull();
  });
});
