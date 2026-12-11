import { Router } from "express";
import { query } from "express-validator";
import { INTERNAL_SERVER_ERROR } from "http-status";
import { QueryFilter, Types } from "mongoose";
import { logger } from "../../../shared/logger";
import { User } from "../../auth/models";
import { createError, validate } from "../../helpers";
import { location } from "../../location";
import { Qso } from "../models";
import { QsoClass } from "../models/Qso";

const router = Router();

/**
 * @openapi
 * /api/qso:
 *  get:
 *    summary: Gets all QSOs, ordered by QSO date (reverse order)
 *    parameters:
 *      - in: query
 *        name: limit
 *        schema:
 *          type: integer
 *        description: Number of QSOs to return (all QSOs if not specified)
 *        required: false
 *      - in: query
 *        name: offset
 *        schema:
 *          type: integer
 *        description: Number of QSOs to skip (0 if not specified)
 *        required: false
 *      - in: query
 *        name: event
 *        schema:
 *          type: string
 *          format: ObjectId
 *        description: Event ID to filter by
 *        required: false
 *      - in: query
 *        name: fromStation
 *        schema:
 *          type: string
 *          format: ObjectId
 *        description: User ID of the station that sent the QSO
 *        required: false
 *      - in: query
 *        name: callsign
 *        schema:
 *          type: string
 *        description: Callsign of the station that received the QSO
 *        required: false
 *    tags:
 *      - auth
 *    responses:
 *      '200':
 *        description: QSOs
 *        content:
 *          application/json:
 *            schema:
 *              type: array
 *              items:
 *                $ref: '#/components/schemas/Qso'
 *      '401':
 *        description: Not logged in or not an admin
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
  "/",
  query("limit").optional().isInt().toInt(),
  query("offset").optional().isInt().toInt(),
  query("event").optional().isMongoId(),
  query("fromStation").optional().isMongoId(),
  query("callsign").optional().isString(),
  query("callsignAnywhere").optional().isString(),
  validate,
  async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string, 10) as number;
      const skip = parseInt(req.query.offset as string, 10) as number;

      const query: QueryFilter<QsoClass> = {};
      if (req.query.event) query.event = String(req.query.event);
      if (req.query.fromStation)
        query.fromStation = String(req.query.fromStation);
      if (req.query.callsign) query.callsign = String(req.query.callsign);
      if (req.query.callsignAnywhere) {
        const callsignAnywhere = String(req.query.callsignAnywhere);
        // fromStation is an ObjectId ref: look the user up by callsign
        const stationUser = await User.findOne(
          { callsign: callsignAnywhere },
          { _id: 1 },
        );
        query.$or = [
          { callsign: callsignAnywhere },
          { fromStationCallsignOverride: callsignAnywhere },
          ...(stationUser
            ? [{ fromStation: stationUser._id as Types.ObjectId }]
            : []),
        ];
      }

      const qsoQuery = Qso.find(query);
      if (limit) qsoQuery.limit(limit);
      if (skip) qsoQuery.skip(skip);

      logger.debug(`QSOs all query: ${JSON.stringify(query)}`);

      const qsos = await qsoQuery
        .sort({ qsoDate: -1 })
        .populate({
          path: "fromStation",
          select: "callsign isDev isAdmin",
        })
        .lean();
      res.json(
        qsos.map((e) => ({
          ...e,
          toLocator:
            e.toStationLat && e.toStationLon
              ? location.calculateQth(e.toStationLat, e.toStationLon)
              : undefined,
        })),
      );
    } catch (err) {
      logger.error("Error in QSOs all");
      logger.error(err);
      return res.status(INTERNAL_SERVER_ERROR).json(createError());
    }
  },
);

export default router;
