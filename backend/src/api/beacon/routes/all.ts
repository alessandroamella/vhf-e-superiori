import { Router } from "express";
import { INTERNAL_SERVER_ERROR } from "http-status";
import { logger } from "../../../shared/logger";
import { createError, validate } from "../../helpers";
import { location } from "../../location";
import { BeaconCache } from "../cache";
import {
  Beacon,
  BeaconLean,
  BeaconLeanWithProp,
  BeaconProperties,
} from "../models";

const router = Router();

/**
 * @openapi
 * /api/beacon:
 *  get:
 *    summary: Gets all Beacons
 *    tags:
 *      - beacon
 *    responses:
 *      '200':
 *        description: Beacons
 *        content:
 *          application/json:
 *            schema:
 *              type: array
 *              items:
 *                $ref: '#/components/schemas/Beacon'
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
router.get("/", validate, async (_req, res) => {
  try {
    // Try to get from cache first
    const cachedBeacons = BeaconCache.getAllBeacons();
    if (cachedBeacons) {
      logger.debug("Returning cached beacons");
      return res.json(cachedBeacons);
    }

    const beacons: BeaconLean[] = await Beacon.find().sort("callsign").lean();
    const beaconsWithProps: BeaconLeanWithProp[] = [];

    // one query for all beacons (was one per beacon): newest first,
    // keep the first properties doc seen for each beacon
    const allProps = await BeaconProperties.find(
      { forBeacon: { $in: beacons.map((b) => b._id) } },
      {
        editAuthor: 0,
        editDate: 0,
      },
    ).sort({ editDate: -1 });
    const latestProps = new Map<string, (typeof allProps)[number]>();
    for (const p of allProps) {
      const key = String(p.forBeacon);
      if (!latestProps.has(key)) latestProps.set(key, p);
    }

    for (const beacon of beacons) {
      const props = latestProps.get(String(beacon._id));
      if (!props) {
        logger.error(`Beacon ${beacon._id} has no properties`);
        logger.error(beacon);
        return res.status(INTERNAL_SERVER_ERROR).json(createError());
      }
      // Populate lat/lon from the Maidenhead locator when missing, so the
      // frontend beacon map can place every beacon without a separate geocode.
      if ((props.lat == null || props.lon == null) && props.locator) {
        const computed = location.calculateLatLon(props.locator);
        if (computed) {
          props.lat = computed[0];
          props.lon = computed[1];
        }
      }
      const beaconWithProps: BeaconLeanWithProp = {
        ...beacon,
        properties: props as unknown as BeaconLeanWithProp["properties"],
      };
      beaconsWithProps.push(beaconWithProps);
    }
    // sort beacons by prop frequency, in ascending order
    beaconsWithProps.sort((a, b) => {
      if (!a.properties || !b.properties) {
        logger.warn(`Beacon ${a._id} or ${b._id} has no properties`);
        return 0;
      }
      return a.properties.frequency - b.properties.frequency;
    });

    // Cache the result
    BeaconCache.setAllBeacons(beaconsWithProps);

    res.json(beaconsWithProps);
  } catch (err) {
    logger.error("Error in Beacons all");
    logger.error(err);
    return res.status(INTERNAL_SERVER_ERROR).json(createError());
  }
});

export default router;
