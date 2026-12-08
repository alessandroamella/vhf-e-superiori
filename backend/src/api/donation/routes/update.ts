import { Request, Response, Router } from "express";
import { checkSchema, matchedData } from "express-validator";
import { INTERNAL_SERVER_ERROR } from "http-status";
import { logger } from "../../../shared/logger";
import { createError, validate } from "../../helpers";
import { getDonationSettings } from "../models";
import updateSchema from "../schemas/updateSchema";

const router = Router();

/**
 * @openapi
 * /api/donation:
 *  put:
 *    summary: Update donation page settings (admin only)
 *    tags:
 *      - donation
 *    requestBody:
 *      required: true
 *      content:
 *        application/json:
 *          schema:
 *            $ref: '#/components/schemas/DonationSettings'
 *    responses:
 *      '200':
 *        description: Updated donation settings
 *        content:
 *          application/json:
 *            schema:
 *              $ref: '#/components/schemas/DonationSettings'
 *      '400':
 *        description: Validation error
 *        content:
 *          application/json:
 *            schema:
 *              $ref: '#/components/schemas/ResErr'
 *      '401':
 *        description: Not an admin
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
router.put(
  "/",
  checkSchema(updateSchema),
  validate,
  async (req: Request, res: Response) => {
    try {
      const data = matchedData(req, { locations: ["body"] });
      const settings = await getDonationSettings();
      settings.set(data);
      await settings.save();
      logger.info(
        `Donation settings updated by ${req.user?.callsign || "unknown"}`,
      );
      res.json(settings.toObject());
    } catch (err) {
      logger.error("Error in donation settings update");
      logger.error(err);
      return res.status(INTERNAL_SERVER_ERROR).json(createError());
    }
  },
);

export default router;
