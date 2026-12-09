import { randomUUID } from "node:crypto";
import { readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { AdifFormatter, AdifParser, SimpleAdif } from "adif-parser-ts";
import { Router } from "express";
import { body, query } from "express-validator";
import { BAD_REQUEST } from "http-status";
import moment from "moment";
import { envs } from "../../../shared";
import { logger } from "../../../shared/logger";
import { convertEdiToAdif } from "../../../utils/edi-to-adif";
import { User, UserDoc } from "../../auth/models";
import { Errors } from "../../errors";
import Event from "../../event/models";
import { createError, validate } from "../../helpers";
import { location } from "../../location";
import isLoggedIn from "../../middlewares/isLoggedIn";
import { Qso } from "../../qso/models";
import { getClientIp } from "../../utils/clientIp";
import { getEventDate } from "../../utils/eventDate";
import { ParsedAdif } from "../interfaces";

const router = Router();

type Exclusion = {
  callsign: string;
  index: number;
};

type Rejection = {
  index: number;
  callsign: string;
  qsoDate: string | null;
  reason: string;
};

/** Base callsign: split on "/" and take the longest part, uppercased */
function baseCallsign(callsign: string): string {
  const parts = callsign.trim().toUpperCase().split("/");
  parts.sort((a, b) => b.length - a.length);
  return parts[0];
}

function parseExclude(exclude: string): Exclusion[] {
  return JSON.parse(exclude).map((e: string) => JSON.parse(e));
}

/**
 * @openapi
 * /api/adif/import:
 *  post:
 *    summary: Parse ADIF file. MUST CONTAIN adif FILE
 *    requestBody:
 *      required: true
 *      content:
 *        application/json:
 *          schema:
 *            type: object
 *            properties:
 *              event:
 *                type: string
 *                format: ObjectId
 *                description: The event the QSO is related to
 *            required:
 *              - event
 *    tags:
 *      - adif
 *    responses:
 *      '200':
 *        description: Parsed ADIF, as { qsos, rejected } where rejected lists skipped records ({ index, callsign, qsoDate, reason })
 *      '400':
 *        description: Invalid ADIF
 *        content:
 *          application/json:
 *            schema:
 *              $ref: '#/components/schemas/ResErr'
 *      '401':
 *        description: Not logged in
 *        content:
 *          application/json:
 *            schema:
 *              $ref: '#/components/schemas/ResErr'
 *      '500':
 *        description: Server error
 *        content:
 *          application/json:
 *            schema:
 *              $ref: '#/components/schemas/ResErr'
 */
router.post(
  "/import",
  body("event").isMongoId(),
  body("exclude")
    .optional()
    .custom((value) => {
      if (typeof value !== "string") {
        logger.debug("Invalid exclude object: not a string");
        throw new Error("Invalid exclude object");
      }
      const obj = parseExclude(value);

      if (
        obj.some(
          (e: Exclusion) =>
            typeof e.callsign !== "string" || typeof e.index !== "number",
        )
      ) {
        logger.debug("Invalid exclude object");
        throw new Error("Invalid exclude object");
      }
      return true;
    })
    .withMessage(Errors.INVALID_ADIF_EXCLUDE),
  body("save").optional().isBoolean().toBoolean(),
  body("fromStationCity").optional().isString(),
  body("fromStationProvince").optional().isString(),
  body("fromStationLat").optional().isNumeric(),
  body("fromStationLon").optional().isNumeric(),
  validate,
  isLoggedIn,
  async (req, res) => {
    const reqUser = req.user as UserDoc | undefined;

    if (!reqUser) {
      throw new Error("No req.user in ADIF import");
    } else if (!req.files) {
      logger.info("No files to upload");
      return res.status(BAD_REQUEST).json(createError(Errors.NO_CONTENT));
    }

    const _adif = req.files.adif;
    if (!_adif) {
      logger.debug("No adif file");
      return res.status(BAD_REQUEST).json(createError(Errors.INVALID_ADIF));
    }
    const uploadedFile = Array.isArray(_adif) ? _adif[0] : _adif;

    const user = await User.findOne({
      _id: reqUser._id,
    });
    if (!user) {
      throw new Error("User not found in ADIF import");
    }

    const event = await Event.findOne({
      _id: req.body.event,
      ...getEventDate(user),
    });
    if (!event) {
      return res.status(BAD_REQUEST).json(createError(Errors.EVENT_NOT_FOUND));
    }

    const { save } = req.body; // toBoolean already converts to boolean

    try {
      const text = await readFile(uploadedFile.tempFilePath, "utf-8");
      await unlink(uploadedFile.tempFilePath);

      // logger.debug("Parsing text");
      // logger.debug(text);

      // EDI (REG1TEST) logs are converted to ADIF first
      const isEdi =
        /\.edi$/i.test(uploadedFile.name || "") || /^\s*\[REG1TEST/i.test(text);
      const parsed = AdifParser.parseAdi(
        isEdi ? convertEdiToAdif(text) : text,
      ) as unknown as ParsedAdif;
      if (isEdi) {
        // EDI keeps own call/locator in the header (PCall/PWWLo): copy them
        // to each record so the station callsign check and locator logic apply
        const h = parsed.header as unknown as Partial<
          Record<"my_call" | "my_gridsquare", string>
        >;
        for (const r of parsed.records) {
          if (h.my_call && !r.station_callsign) r.station_callsign = h.my_call;
          if (h.my_gridsquare && !r.my_gridsquare)
            r.my_gridsquare = h.my_gridsquare;
        }
        logger.info(
          `ADIF import: converted EDI log with ${parsed.records.length} QSO(s) for user ${user.callsign}`,
        );
      }

      // logger.debug("Parsed ADIF");
      // logger.debug(parsed);

      const exclude = req.body.exclude ? parseExclude(req.body.exclude) : [];

      // Station callsign check
      const fileCallsign = (
        parsed.records.find((r) => r.station_callsign?.trim())
          ?.station_callsign ||
        parsed.records.find((r) => r.operator?.trim())?.operator ||
        ""
      )
        .trim()
        .toUpperCase();
      let fromStationCallsignOverride: string | undefined;
      if (
        fileCallsign &&
        baseCallsign(fileCallsign) !== baseCallsign(user.callsign)
      ) {
        if (!user.isAdmin) {
          logger.warn(
            `ADIF import rejected: user ${user.callsign} (${user._id}) ip ${getClientIp(req)} file callsign ${fileCallsign} mismatch`,
          );
          return res
            .status(BAD_REQUEST)
            .json(createError(Errors.ADIF_STATION_CALLSIGN_MISMATCH));
        }
        fromStationCallsignOverride = fileCallsign;
      }

      const eventStart = moment
        .utc(event.date)
        .startOf("day")
        .subtract(12, "hours");
      const eventEnd = moment.utc(event.date).endOf("day").add(12, "hours");

      const adifImportId = randomUUID();
      const ip = getClientIp(req);
      const createdBy = (req.realUser ?? user)._id;

      // Duplicate detection: same sender, same callsign, same band,
      // within DUP_WINDOW_MS, both against the DB and inside the file
      const DUP_WINDOW_MS = 2 * 60 * 1000;
      const normBand = (b?: string) => (b || "").trim().toUpperCase();
      const existingQsos = await Qso.find(
        {
          event: event._id,
          callsign: {
            $in: [
              ...new Set(
                parsed.records
                  .map((r) => r.call?.trim().toUpperCase())
                  .filter(Boolean),
              ),
            ],
          },
          ...(fromStationCallsignOverride
            ? { fromStationCallsignOverride }
            : {
                fromStation: user._id,
                fromStationCallsignOverride: { $in: [null, ""] },
              }),
        },
        { callsign: 1, band: 1, qsoDate: 1 },
      ).lean();
      const seen: { callsign: string; band: string; time: number }[] =
        existingQsos.map((e) => ({
          callsign: e.callsign.toUpperCase(),
          band: normBand(e.band),
          time: new Date(e.qsoDate).getTime(),
        }));
      const isDuplicate = (callsign: string, band: string, time: number) =>
        seen.some(
          (e) =>
            e.callsign === callsign &&
            e.band === band &&
            Math.abs(e.time - time) <= DUP_WINDOW_MS,
        );

      const qsos = [];
      const rejected: Rejection[] = [];
      for (const [i, q] of parsed.records.entries()) {
        if (exclude.some((e) => e.callsign === q.call && e.index === i)) {
          logger.debug(`Excluding QSO with ${q.call}`);
          continue;
        }

        // ADIF dates/times are UTC
        const qsoMoment = moment.utc(
          `${q.qso_date}-${q.time_on}`,
          "YYYYMMDD-HHmmss", // date is YYYYMMDD, time is HHMMSS
        );
        if (!qsoMoment.isValid()) {
          rejected.push({
            index: i,
            callsign: q.call,
            qsoDate: null,
            reason: "INVALID_DATE",
          });
          continue;
        }
        if (qsoMoment.isBefore(eventStart) || qsoMoment.isAfter(eventEnd)) {
          rejected.push({
            index: i,
            callsign: q.call,
            qsoDate: qsoMoment.toISOString(),
            reason: "OUTSIDE_EVENT_DATE",
          });
          continue;
        }

        const dupKey = {
          callsign: (q.call || "").trim().toUpperCase(),
          band: normBand(q.band),
          time: qsoMoment.valueOf(),
        };
        if (isDuplicate(dupKey.callsign, dupKey.band, dupKey.time)) {
          rejected.push({
            index: i,
            callsign: q.call,
            qsoDate: qsoMoment.toISOString(),
            reason: "DUPLICATE",
          });
          continue;
        }
        seen.push(dupKey);

        // Contacted station position: GRIDSQUARE first (no API call),
        // otherwise geocode ADDRESS (only when saving)
        let lat: number | undefined, lon: number | undefined;
        const toLocatorCoords =
          q.gridsquare && location.calculateLatLon(q.gridsquare);
        if (toLocatorCoords) {
          lat = toLocatorCoords[0];
          lon = toLocatorCoords[1];
          logger.debug(
            `Using locator ${q.gridsquare} for ${q.call} - ${q.freq} - ${lat}, ${lon}`,
          );
        } else if (q.address && save) {
          const addr = await location.geocode(q.address);

          lat = addr?.geometry.location.lat;
          lon = addr?.geometry.location.lng;

          logger.debug(
            `Geocoded ${q.address} for ${q.call} - ${q.freq} to ${addr?.formatted_address} - ${lat}, ${lon}`,
          );
        }

        // parseFloat: parseInt truncated coordinates (44.49 -> 44)
        const formLat = parseFloat(req.body.fromStationLat);
        const formLon = parseFloat(req.body.fromStationLon);
        let fromStationLat: number | undefined = Number.isFinite(formLat)
          ? formLat
          : undefined;
        let fromStationLon: number | undefined = Number.isFinite(formLon)
          ? formLon
          : undefined;
        let locator: string | null = null;

        // Prefer the MY_GRIDSQUARE from the ADIF file (the logging
        // station's own locator) over the form's current locator, which
        // may belong to whoever is performing the import (e.g. an admin
        // importing on behalf of another user)
        if (q.my_gridsquare) {
          const adifCoords = location.calculateLatLon(q.my_gridsquare);
          if (adifCoords) {
            fromStationLat = adifCoords[0];
            fromStationLon = adifCoords[1];
            locator = q.my_gridsquare;

            logger.debug(
              `Using MY_GRIDSQUARE ${q.my_gridsquare} from ADIF for ${q.call} as fromStation locator`,
            );
          }
        }

        if (!locator && fromStationLat != null && fromStationLon != null) {
          try {
            locator = location.calculateQth(fromStationLat, fromStationLon);
          } catch (err) {
            logger.debug("Error while calculating locator");
            logger.debug(err);
          }
        }

        const qso = await new Qso({
          fromStation: user._id,
          fromStationCity: req.body.fromStationCity,
          fromStationProvince: req.body.fromStationProvince,
          fromStationLat,
          fromStationLon,
          callsign: q.call,
          mode: q.mode,
          frequency: q.freq,
          band: q.band,
          qsoDate: qsoMoment.toDate(),
          fromStationCallsignOverride,
          toStationLat: lat,
          toStationLon: lon,
          event: event._id,
          notes: q.comment,
          // `locator` is the SENDING station's locator (see Qso pre-save hook)
          locator: locator || undefined,
          rst: parseInt(q.rst_sent, 10) || 59,
          email: q.email,
          ...(save
            ? {
                createdBy,
                createdFromIp: ip,
                source: "adif",
                adifImportId,
              }
            : {}),
        }).populate({
          path: "fromStation",
          select: "callsign",
        });
        if (save) await qso.save();
        qsos.push({ ...qso.toObject(), adifIndex: i });
      }

      logger.debug(
        `Parsed ADIF with ${qsos.length} QSOs, ${rejected.length} rejected`,
      );

      if (save) {
        logger.info(
          `ADIF import ${adifImportId}: user ${user.callsign} (${user._id})${
            req.realUser
              ? ` [real user ${req.realUser.callsign} (${req.realUser._id})]`
              : ""
          } ip ${ip} event ${event.name} (${event._id}) saved ${qsos.length} rejected ${rejected.length} fileCallsign ${fileCallsign || "-"} filename ${uploadedFile.name}`,
        );
      }

      res.json({ qsos, rejected });
    } catch (err) {
      logger.warn("Error while parsing ADIF");
      logger.warn(err);
      res.status(BAD_REQUEST).json(createError(Errors.INVALID_ADIF));
    }
  },
);

/**
 * @openapi
 * /api/adif/export:
 *  get:
 *    summary: Export given QSOs to ADIF file
 *    parameters:
 *      - in: path
 *        name: qsos
 *        schema:
 *          type: string
 *        required: true
 *        description: Comma separated list of QSO ObjectIds
 *      - in: path
 *        name: event
 *        schema:
 *          type: string
 *          format: ObjectId
 *        required: true
 *        description: The event the QSOs are related to
 *    tags:
 *      - adif
 *    responses:
 *      '200':
 *        description: ADIF file
 *      '400':
 *        description: Invalid QSOs
 *        content:
 *          application/json:
 *            schema:
 *              $ref: '#/components/schemas/ResErr'
 *      '401':
 *        description: Not logged in
 *        content:
 *          application/json:
 *            schema:
 *              $ref: '#/components/schemas/ResErr'
 *      '500':
 *        description: Server error
 *        content:
 *          application/json:
 *            schema:
 *              $ref: '#/components/schemas/ResErr'
 */
router.get(
  "/export",
  query("qsos")
    .isString()
    .custom((value) => {
      if (!value.match(/^[0-9a-fA-F]{24}(,[0-9a-fA-F]{24})*$/)) {
        throw new Error("Invalid QSOs");
      }
      return true;
    }),
  query("event").isMongoId(),

  validate,
  isLoggedIn,
  async (req, res) => {
    const reqUser = req.user as UserDoc | undefined;

    if (!reqUser) {
      throw new Error("No req.user in ADIF export");
    }

    const user = await User.findOne({
      _id: reqUser._id,
    });
    if (!user) {
      throw new Error("User not found in ADIF export");
    }

    const event = await Event.findOne({
      _id: req.query.event,
      ...getEventDate(user),
    });
    if (!event) {
      return res.status(BAD_REQUEST).json(createError(Errors.EVENT_NOT_FOUND));
    }

    // no longer required
    // if (!user.isAdmin) {
    //     const joinRequest = await JoinRequest.findOne({
    //         forEvent: event._id,
    //         fromUser: user._id
    //     });
    //     if (!joinRequest) {
    //         return res
    //             .status(BAD_REQUEST)
    //             .json(createError(Errors.JOIN_REQUEST_NOT_FOUND));
    //     }
    // }

    const qsos = await Qso.find({
      _id: { $in: (req.query.qsos as string).split(",") },
    });

    if (qsos.length === 0) {
      return res.status(BAD_REQUEST).json(createError(Errors.DOC_NOT_FOUND));
    }

    const obj: SimpleAdif = {
      header: {
        adif_ver: "3.1.0",
        programid: "VHFeSuperiori",
        programversion: "0.0.1",
      },
      records: qsos.map((q) => {
        return {
          call: q.callsign,
          mode: q.mode,
          band: q.band,
          qso_date: moment.utc(q.qsoDate).format("YYYYMMDD"),
          time_on: moment.utc(q.qsoDate).format("HHmmss"),
        };
      }),
    };

    const adif = AdifFormatter.formatAdi(obj);

    // save to temp file
    const fileName = `vhfesuperiori_export_${moment().format(
      "YYYYMMDDHHmmss",
    )}.adi`;
    const tempFile = path.join(
      envs.BASE_TEMP_DIR,
      envs.FILE_UPLOAD_TMP_FOLDER,
      fileName,
    );
    await writeFile(tempFile, adif);

    res.download(tempFile, fileName, async () => {
      await unlink(tempFile);
    });
  },
);

export default router;
