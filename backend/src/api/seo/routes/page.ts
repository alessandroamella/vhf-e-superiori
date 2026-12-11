import { Router } from "express";
import { query } from "express-validator";
import { BAD_REQUEST, INTERNAL_SERVER_ERROR, NOT_FOUND } from "http-status";
import { logger } from "../../../shared/logger";
import { Errors } from "../../errors";
import { createError, validate } from "../../helpers";
import { buildPage, SeoBadId } from "../builders";
import { SeoNotFound } from "../types";

const router = Router();

/**
 * @openapi
 * /api/seo/page:
 *  get:
 *    summary: Social-preview metadata and Markdown version of a public page
 *    parameters:
 *      - in: query
 *        name: path
 *        schema:
 *          type: string
 *        required: true
 *        description: Frontend pathname (e.g. /blog/<id>)
 *    tags:
 *      - seo
 *    responses:
 *      '200':
 *        description: title, description, image (optional), type, canonical, markdown
 *      '400':
 *        description: Invalid path or ObjectId
 *      '404':
 *        description: Unsupported path or entity not public/not found
 */
router.get(
  "/page",
  query("path").isString().isLength({ min: 1, max: 300 }),
  validate,
  async (req, res) => {
    try {
      const page = await buildPage(req.query.path as string);
      res.set("Cache-Control", "public, max-age=60");
      return res.json(page);
    } catch (err) {
      if (err instanceof SeoBadId) {
        return res
          .status(BAD_REQUEST)
          .json(createError(Errors.INVALID_OBJECT_ID));
      }
      if (err instanceof SeoNotFound) {
        return res
          .status(NOT_FOUND)
          .json(createError(Errors.SEO_PAGE_NOT_FOUND));
      }
      logger.error("Error in seo page");
      logger.error(err);
      return res.status(INTERNAL_SERVER_ERROR).json(createError());
    }
  },
);

export default router;
