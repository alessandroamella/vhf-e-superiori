import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { convertEdiToAdif } from "../src/utils/edi-to-adif";

describe("EDI -> ADIF", () => {
  const edi = readFileSync(path.join(__dirname, "fixtures/sample.edi"), "utf8");
  const adif = convertEdiToAdif(edi);

  it("emits one record per QSO", () => {
    expect(adif.match(/<EOR>/g)).toHaveLength(2);
  });

  it("maps call, gridsquare, band, date", () => {
    expect(adif).toContain("<CALL:6>IK4ABC");
    expect(adif).toContain("<GRIDSQUARE:6>JN54PL");
    expect(adif).toMatch(/<QSO_DATE:8(:D)?>20261201/);
    expect(adif).toMatch(/<BAND:\d+>2m/i);
  });
});
