import { isDocument } from "@typegoose/typegoose";
import { Router } from "express";
import { param } from "express-validator";
import { BAD_REQUEST, INTERNAL_SERVER_ERROR } from "http-status";
import moment from "moment";
import { logger } from "../../../shared";
import { assignQsoFrequency } from "../../../utils/bands";
import { odxByFrequency, topOdx } from "../../../utils/distance";
import type { UserDoc } from "../../auth/models";
import { Errors } from "../../errors";
import Event, { EventDoc } from "../../event/models";
import { createError, validate } from "../../helpers";
import JoinRequest, { JoinRequestDoc } from "../../joinRequest/models";
import { Qso, QsoDoc } from "../../qso/models";
import { yearlyRankingsCache } from "../cache";
import { Ranking } from "../schemas";

const router = Router();

const CACHE_EXPIRATION_MS = 5 * 60 * 1000; // 5 minutes (current year)
const PAST_YEAR_CACHE_EXPIRATION_MS = 6 * 60 * 60 * 1000; // 6 hours (past years barely change)

type RankingExtended = Ranking & { isStation: boolean };

// Reusable ranking calculation function (used by both endpoints)
const calculateRankings = async (
  eventId: string | null,
  qsos: QsoDoc[],
  stations: JoinRequestDoc[],
): Promise<{
  stationRankings: RankingExtended[];
  userRankings: RankingExtended[];
}> => {
  const stationCallsigns = new Set<string>(
    stations
      .filter((e) => isDocument(e.fromUser))
      .map((e) => (e.fromUser as unknown as UserDoc).callsign),
  );

  // also add eventually overridden callsigns
  for (const { fromStationCallsignOverride } of qsos.filter(
    (e) =>
      isDocument(e.fromStation) &&
      e.fromStationCallsignOverride &&
      stationCallsigns.has(e.fromStation.callsign),
  )) {
    stationCallsigns.add(fromStationCallsignOverride!);
  }

  const map = new Map<string, { qsos: QsoDoc[]; isStation: boolean }>();
  for (const qso of qsos) {
    if (!map.has(qso.callsign)) {
      map.set(qso.callsign, {
        qsos: [],
        isStation: stationCallsigns.has(qso.callsign),
      });
    }
    map.get(qso.callsign)!.qsos.push(qso);

    if (!isDocument(qso.fromStation)) {
      logger.error(
        `QSO.fromStation ${qso.fromStation} is not a document for QSO ${
          qso._id
        } ${eventId ? `in event ${eventId}` : ""}`,
      );
      continue;
    }

    const fromCallsign =
      qso.fromStationCallsignOverride || qso.fromStation.callsign;

    if (!map.has(fromCallsign)) {
      map.set(fromCallsign, {
        qsos: [],
        isStation: stationCallsigns.has(fromCallsign),
      });
    }
    map.get(fromCallsign)!.qsos.push(qso);
  }

  const _rankings: (Omit<Ranking, "position"> & {
    isStation: boolean;
  })[] = [];
  for (const [callsign, data] of map) {
    _rankings.push({
      callsign,
      qsos: data.qsos,
      isStation: data.isStation,
      // 2 points if QSO to a station, 1 point if not
      points: data.qsos.reduce(
        (acc, qso) =>
          acc +
          // if by station or to station is event station, 2 points
          ([qso.callsign, callsign].some((e) => stationCallsigns.has(e))
            ? 2
            : 1),
        0,
      ),
    });
  }

  _rankings.sort((a, b) => b.points - a.points);

  const [stationRankings, userRankings] = [true, false].map((b) =>
    _rankings
      .filter((e) => e.isStation === b)
      .map((ranking, index) => {
        const { ...rest } = ranking; // Keep isStation here!
        logger.debug(
          `Ranking for ${rest.isStation ? "station" : "hunter"} ${
            ranking.callsign
          } has ${ranking.qsos.length} QSOs and ${
            ranking.points
          } points ${eventId ? `in event ${eventId}` : ""}`,
        );
        return {
          ...rest,
          position: index + 1,
        };
      }),
  );
  return { stationRankings, userRankings };
};

/**
 * @openapi
 * /api/rankings/{id}:
 *  get:
 *    summary: Gets rankings for a specific event
 *    parameters:
 *      - in: path
 *        name: id
 *        schema:
 *          type: string
 *          format: ObjectId
 *        required: true
 *        description: ObjectId of the event
 *    tags:
 *      - rankings
 *    responses:
 *      '200':
 *        description: Rankings of the event
 *        content:
 *          application/json:
 *            type: object
 *            properties:
 *              event:
 *                  $ref: '#/components/schemas/Event'
 *              rankings:
 *                  type: object
 *                  properties:
 *                    stationRankings:
 *                      type: array
 *                      items:
 *                        $ref: '#/components/schemas/Ranking'
 *                    userRankings:
 *                      type: array
 *                      items:
 *                        $ref: '#/components/schemas/Ranking'
 *              required:
 *                - event
 *                - rankings
 *      '500':
 *        description: Server error
 *        content:
 *          application/json:
 *            schema:
 *              $ref: '#/components/schemas/ResErr'
 */
router.get(
  "/:_id",
  param("_id").isMongoId().withMessage(Errors.INVALID_OBJECT_ID),
  validate,
  async (req, res) => {
    logger.debug(`Getting rankings for event: ${req.params._id}`);

    let event: EventDoc;
    try {
      const _event = await Event.findOne(
        { _id: req.params._id },
        {
          name: 1,
          description: 1,
          band: 1,
          date: 1,
          logoUrl: 1,
          imageHref: 1,
        },
      );
      if (!_event) {
        return res
          .status(BAD_REQUEST)
          .json(createError(Errors.EVENT_NOT_FOUND));
      }
      event = _event as unknown as EventDoc;
    } catch (err) {
      logger.error("Error getting event for rankings");
      logger.error(err);
      return res.status(INTERNAL_SERVER_ERROR).json(createError());
    }

    // Get rankings
    const qsos = (await Qso.find(
      { event: event._id },
      {
        emailSent: 0,
        event: 0,
        updatedAt: 0,
        __v: 0,
      },
    ).populate({
      path: "fromStation",
      select: "callsign isDev isAdmin",
    })) as unknown as QsoDoc[];

    const stations = await JoinRequest.find({
      forEvent: event._id,
      isApproved: true,
    }).populate({
      path: "fromUser",
      select: "callsign isDev isAdmin",
    });

    const { stationRankings, userRankings } = await calculateRankings(
      event._id.toString(),
      qsos,
      stations,
    );

    res.json({
      event,
      rankings: { stationRankings, userRankings, odx: topOdx(qsos) },
    });
  },
);

/**
 * @openapi
 * /api/rankings:
 *  get:
 *    summary: Gets rankings for the current solar year, aggregated from each event
 *    tags:
 *      - rankings
 *    responses:
 *      '200':
 *        description: Rankings of the current solar year
 *        content:
 *          application/json:
 *            type: object
 *            properties:
 *              event:
 *                  type: 'null'
 *                  description: Event is null for yearly rankings
 *              rankings:
 *                  type: object
 *                  properties:
 *                    stationRankings:
 *                      type: array
 *                      items:
 *                        $ref: '#/components/schemas/Ranking'
 *                    userRankings:
 *                      type: array
 *                      items:
 *                        $ref: '#/components/schemas/Ranking'
 *              required:
 *                - event
 *                - rankings
 *      '500':
 *        description: Server error
 *        content:
 *          application/json:
 *            schema:
 *              $ref: '#/components/schemas/ResErr'
 */
router.get("/", async (req, res) => {
  const parsedYear = req.query.year
    ? parseInt(req.query.year as string, 10)
    : moment().year();
  if (!Number.isFinite(parsedYear) || parsedYear < 2000 || parsedYear > 2100) {
    return res.status(400).json({ err: "Invalid year" });
  }
  const year = parsedYear;
  logger.debug(`Getting rankings for year ${year}`);

  const startOfYear = moment().year(year).startOf("year");
  const endOfYear = moment().year(year).endOf("year");

  const isCurrentYear = year === moment().year();

  // Check cache
  const cached = yearlyRankingsCache.get(year);
  if (
    cached &&
    moment().diff(cached.date) <
      (isCurrentYear ? CACHE_EXPIRATION_MS : PAST_YEAR_CACHE_EXPIRATION_MS)
  ) {
    logger.debug(`Returning yearly rankings for ${year} from cache`);
    return res.json({ event: null, rankings: cached.data });
  }

  if (isCurrentYear) {
    logger.debug("Cache miss or expired, recalculating yearly rankings");
  } else {
    logger.debug(`Calculating rankings for year ${year}`);
  }

  // Get all events for the year
  const events = await Event.find(
    {
      date: {
        $gte: startOfYear.toDate(),
        $lte: isCurrentYear ? new Date() : endOfYear.toDate(),
      },
    },
    { _id: 1, frequenciesMhz: 1 },
  ).sort({ date: 1 }); // Sort by date to process in chronological order

  if (!events || events.length === 0) {
    logger.debug("No events found for the current solar year.");
    yearlyRankingsCache.set(year, {
      date: moment(),
      data: { stationRankings: [], userRankings: [], odxByFrequency: [] },
    }); // Cache empty result
    return res.json({
      event: null,
      rankings: { stationRankings: [], userRankings: [], odxByFrequency: [] },
    });
  }

  const aggregatedRankingsMap = new Map<
    string,
    {
      callsign: string;
      qsos: QsoDoc[];
      points: number;
      isStation: boolean; // Keep track of if was station in *any* event
    }
  >();

  const allYearQsos: QsoDoc[] = [];
  const qsosByEvent: { frequencyMhz?: number | null; qsos: QsoDoc[] }[] = [];
  for (const event of events) {
    logger.debug(`Processing event ${event._id} for yearly rankings`);

    const qsos = (await Qso.find(
      { event: event._id },
      {
        emailSent: 0,
        event: 0,
        updatedAt: 0,
        __v: 0,
      },
    ).populate({
      path: "fromStation",
      select: "callsign isDev isAdmin",
    })) as unknown as QsoDoc[];

    allYearQsos.push(...qsos);
    // dual-band events: each QSO goes to the frequency it was made on
    for (const qso of qsos) {
      qsosByEvent.push({
        frequencyMhz: assignQsoFrequency(event.frequenciesMhz, qso),
        qsos: [qso],
      });
    }

    const stations = await JoinRequest.find({
      forEvent: event._id,
      isApproved: true,
    }).populate({
      path: "fromUser",
      select: "callsign isDev isAdmin",
    });

    const eventRankingsResult = await calculateRankings(
      event._id.toString(),
      qsos,
      stations,
    );
    const allEventRankings = [
      ...eventRankingsResult.stationRankings,
      ...eventRankingsResult.userRankings,
    ];

    for (const ranking of allEventRankings) {
      const {
        callsign,
        qsos: eventQSOs,
        points: eventPoints,
        isStation,
      } = ranking; // Now isStation is correctly destructured

      if (aggregatedRankingsMap.has(callsign)) {
        const existingRanking = aggregatedRankingsMap.get(callsign)!;
        aggregatedRankingsMap.set(callsign, {
          callsign,
          qsos: [...existingRanking.qsos, ...eventQSOs],
          points: existingRanking.points + eventPoints,
          isStation: existingRanking.isStation || isStation, // Use isStation directly from ranking
        });
      } else {
        aggregatedRankingsMap.set(callsign, {
          callsign,
          qsos: eventQSOs,
          points: eventPoints,
          isStation: isStation, // Use isStation directly from ranking
        });
      }
    }
  }

  const _aggregatedRankings: (Omit<Ranking, "position"> & {
    isStation: boolean;
  })[] = Array.from(aggregatedRankingsMap.values());
  _aggregatedRankings.sort((a, b) => b.points - a.points);

  const [stationRankings, userRankings] = [true, false].map((b) =>
    _aggregatedRankings
      .filter((e) => e.isStation === b)
      .map((ranking, index) => {
        const { ...rest } = ranking; // Keep isStation here for final response too, if needed in response. If not, can destructure it out here like before for response shaping.
        logger.debug(
          `Aggregated Ranking for ${
            rest.isStation ? "station" : "hunter"
          } ${ranking.callsign} has ${ranking.qsos.length} QSOs and ${
            ranking.points
          } points`,
        );
        return {
          ...rest,
          position: index + 1,
        };
      }),
  );

  const rankingsData = {
    stationRankings,
    userRankings,
    odx: topOdx(allYearQsos),
    odxByFrequency: odxByFrequency(qsosByEvent),
  };
  yearlyRankingsCache.set(year, { date: moment(), data: rankingsData });
  res.json({ event: null, rankings: rankingsData });
});

export default router;
