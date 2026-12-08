import { Router } from "express";
import { INTERNAL_SERVER_ERROR } from "http-status";
import { logger } from "../../../shared/logger";
import { createError } from "../../helpers";
import { getDonationSettings } from "../models";

const router = Router();

/**
 * @openapi
 * /api/donation:
 *  get:
 *    summary: Get donation page settings (PayPal.me, bank transfer, supporters)
 *    tags:
 *      - donation
 *    responses:
 *      '200':
 *        description: Donation settings
 *        content:
 *          application/json:
 *            schema:
 *              $ref: '#/components/schemas/DonationSettings'
 *      '500':
 *        description: Server error
 *        content:
 *          application/json:
 *            schema:
 *              $ref: '#/components/schemas/ResErr'
 */
router.get("/", async (_req, res) => {
  try {
    const settings = await getDonationSettings();
    res.json(settings.toObject());
  } catch (err) {
    logger.error("Error in donation settings get");
    logger.error(err);
    return res.status(INTERNAL_SERVER_ERROR).json(createError());
  }
});

export default router;
