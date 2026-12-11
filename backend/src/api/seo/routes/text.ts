import { Router } from "express";
import { INTERNAL_SERVER_ERROR } from "http-status";
import { logger } from "../../../shared/logger";
import { createError } from "../../helpers";
import { buildLlmsFull, buildLlmsTxt } from "../builders/llms";
import { buildSitemap } from "../builders/sitemap";
import { cached } from "../utils/cache";

const router = Router();

const serve =
  (key: string, contentType: string, build: () => Promise<string>) =>
  async (_req: unknown, res: import("express").Response) => {
    try {
      const body = await cached(key, build);
      res.set("Cache-Control", "public, max-age=600");
      res.type(contentType).send(body);
    } catch (err) {
      logger.error(`Error in seo ${key}`);
      logger.error(err);
      res.status(INTERNAL_SERVER_ERROR).json(createError());
    }
  };

/**
 * @openapi
 * /api/seo/llms.txt:
 *  get:
 *    summary: llms.txt index (llmstxt.org format), cached 10 minutes
 *    tags:
 *      - seo
 *    responses:
 *      '200':
 *        description: Markdown index
 *        content:
 *          text/markdown:
 *            schema:
 *              type: string
 */
router.get(
  "/llms.txt",
  serve("llms", "text/markdown; charset=utf-8", buildLlmsTxt),
);

/**
 * @openapi
 * /api/seo/llms-full.txt:
 *  get:
 *    summary: Full public content as a single Markdown file, cached 10 minutes
 *    tags:
 *      - seo
 *    responses:
 *      '200':
 *        description: Markdown
 *        content:
 *          text/markdown:
 *            schema:
 *              type: string
 */
router.get(
  "/llms-full.txt",
  serve("llms-full", "text/markdown; charset=utf-8", buildLlmsFull),
);

/**
 * @openapi
 * /api/seo/sitemap.xml:
 *  get:
 *    summary: XML sitemap of public pages, cached 10 minutes
 *    tags:
 *      - seo
 *    responses:
 *      '200':
 *        description: Sitemap
 *        content:
 *          application/xml:
 *            schema:
 *              type: string
 */
router.get(
  "/sitemap.xml",
  serve("sitemap", "application/xml; charset=utf-8", buildSitemap),
);

export default router;
