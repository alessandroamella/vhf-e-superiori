import { describe, expect, it } from "vitest";
import { bandFromFrequency, bandLabel } from "../src/utils/bands";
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
