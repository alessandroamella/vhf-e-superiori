import type { Moment } from "moment";
import type { OdxBucket, OdxEntry } from "../../utils/distance";
import type { Ranking } from "./schemas";

// In-memory cache for yearly rankings, per year
export type YearlyRankingsCacheEntry = {
  date: Moment;
  data: {
    stationRankings: Ranking[];
    userRankings: Ranking[];
    odx?: OdxEntry[];
    odxByFrequency?: OdxBucket[];
  };
};

export const yearlyRankingsCache = new Map<number, YearlyRankingsCacheEntry>();

/** Drop cached yearly rankings, e.g. after an admin edits a QSO. */
export function clearYearlyRankingsCache() {
  yearlyRankingsCache.clear();
}
