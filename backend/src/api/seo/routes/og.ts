import { Router } from "express";
import { query } from "express-validator";
import { BAD_REQUEST, INTERNAL_SERVER_ERROR, NOT_FOUND } from "http-status";
import { logger } from "../../../shared/logger";
import { Errors } from "../../errors";
import { createError, validate } from "../../helpers";
import { buildPageWithCard, normalizePath, SeoBadId } from "../builders";
import { SeoNotFound } from "../types";
import { getCard } from "../utils/ogRender";

const router = Router();

/**
 * @openapi
 * /api/seo/og.png:
 *  get:
 *    summary: Generated 1200x630 social card (Open Graph image) for a public page
 *    parameters:
 *      - in: query
 *        name: path
 *        schema:
 *          type: string
 *        required: true
 *        description: Frontend pathname (e.g. /event/<id>)
 *      - in: query
 *        name: v
 *        schema:
 *          type: string
 *        required: false
 *        description: Cache-busting version (ignored by the server)
 *    tags:
 *      - seo
 *    responses:
 *      '200':
 *        description: PNG image
 *        content:
 *          image/png:
 *            schema:
 *              type: string
 *              format: binary
 *      '400':
 *        description: Invalid path or ObjectId
 *      '404':
 *        description: Unsupported path or entity not public/not found
 */
router.get(
  "/og.png",
  query("path").isString().isLength({ min: 1, max: 300 }),
  validate,
  async (req, res) => {
    try {
      const page = await buildPageWithCard(req.query.path as string);
      const version = new URL(page.image).searchParams.get("v") ?? "";
      const key = `${normalizePath(req.query.path as string)}|${version}`;
      const png = await getCard(key, page.card);
      res.set({
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=86400, immutable",
        "Content-Length": String(png.length),
      });
      return res.send(png);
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
      logger.error("Error in seo og card");
      logger.error(err);
      return res.status(INTERNAL_SERVER_ERROR).json(createError());
    }
  },
);

export default router;
