import { stat, unlink } from "node:fs/promises";
import { Request, Response, Router } from "express";
import fileUpload from "express-fileupload";
import { checkSchema, param } from "express-validator";
import { BAD_REQUEST, INTERNAL_SERVER_ERROR } from "http-status";
import sharp from "sharp";
import { logger } from "../../../shared";
import { s3Client as s3 } from "../../aws";
import { Errors } from "../../errors";
import { createError, validate } from "../../helpers";
import { BlogPost } from "../models";
import updateSchema from "../schemas/updateSchema";

const router = Router();

/**
 * @openapi
 * /api/blog/{_id}:
 *  put:
 *    summary: Updates a blog post (admin only). All fields are optional. Add "content" with extra files to upload, "postPic" with a new post pic
 *    parameters:
 *      - in: path
 *        name: _id
 *        schema:
 *          type: string
 *          format: ObjectId
 *        required: true
 *        description: ObjectId of the blog post to update
 *    requestBody:
 *      required: true
 *      content:
 *        multipart/form-data:
 *          schema:
 *            $ref: '#/components/schemas/BlogPost'
 *    tags:
 *      - blog
 *    responses:
 *      '200':
 *        description: Post updated
 *        content:
 *          application/json:
 *            schema:
 *              $ref: '#/components/schemas/BlogPost'
 *      '400':
 *        description: Data validation failed or post not found
 *        content:
 *          application/json:
 *            schema:
 *              $ref: '#/components/schemas/ResErr'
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
router.put(
  "/:_id",
  param("_id").isMongoId(),
  checkSchema(updateSchema),
  validate,
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new Error("No req.user in blog post update");
    }

    const _imgs = req.files?.content ?? [];
    const imgs: fileUpload.UploadedFile[] = Array.isArray(_imgs)
      ? _imgs
      : [_imgs];

    const _postPic = req.files?.postPic ?? [];
    const postPic: fileUpload.UploadedFile | undefined = Array.isArray(_postPic)
      ? _postPic[0]
      : _postPic;

    try {
      const blogPost = await BlogPost.findOne({ _id: req.params._id });
      if (!blogPost) {
        return res.status(BAD_REQUEST).json(createError(Errors.POST_NOT_FOUND));
      }

      const { title, contentMd } = req.body;
      if (typeof title === "string") blogPost.title = title;
      if (typeof contentMd === "string") blogPost.contentMd = contentMd;
      if (typeof req.body.tags === "string") {
        const tags = JSON.parse(req.body.tags);
        if (tags.length < 1) {
          return res.status(BAD_REQUEST).json(createError(Errors.INVALID_TAGS));
        }
        blogPost.tags = tags;
      }

      for (const f of [postPic, ...imgs].filter((f) => f)) {
        const originalStat = await stat(f.tempFilePath);
        const originalSizeKb = originalStat.size / 1024;

        if (originalSizeKb > 1024 * 3) {
          logger.debug(`Compressing picture ${f.tempFilePath}`);
          const minifiedPath = `${f.tempFilePath}.min.jpg`;
          await sharp(f.tempFilePath)
            .jpeg({ quality: 80 })
            .toFile(minifiedPath);

          const newStat = await stat(minifiedPath);
          const newSizeKb = newStat.size / 1024;

          logger.info(
            `Minified picture for blog post ${blogPost._id} saved to ${minifiedPath} (${originalSizeKb}Kb -> ${newSizeKb}Kb)`,
          );
          await unlink(f.tempFilePath);
          f.tempFilePath = minifiedPath;
          f.mimetype = "image/jpeg";
        } else {
          logger.info(
            `Picture ${f.tempFilePath} is small enough (${originalSizeKb}Kb), not minifying`,
          );
        }

        const awsPath = await s3.uploadFile({
          fileName: s3.generateFileName({
            userId: req.user._id.toString(),
            mimeType: f.mimetype,
          }),
          filePath: f.tempFilePath,
          mimeType: f.mimetype,
          folder: "pics",
        });

        logger.info(
          `Minified file for blog post ${blogPost._id} uploaded to ${awsPath}`,
        );

        if (f.md5 === postPic?.md5) {
          logger.debug(`Setting post pic to ${awsPath}`);
          blogPost.image = awsPath;
        }
        logger.debug(`Adding file to post: ${awsPath}`);
        blogPost.fileContents.push(awsPath);
      }

      try {
        await blogPost.validate();
      } catch (err) {
        logger.debug("Error while validating post");
        logger.debug(err);
        return res.status(BAD_REQUEST).json(createError(Errors.INVALID_POST));
      }

      await blogPost.save();

      const updated = await BlogPost.findOne({ _id: blogPost._id }).populate({
        path: "fromUser",
        select: "callsign isDev isAdmin",
      });
      res.json(updated);
    } catch (err) {
      logger.error("Error while updating blog post");
      logger.error(err);
      res.status(INTERNAL_SERVER_ERROR).json(createError());
    }
  },
);

export default router;
