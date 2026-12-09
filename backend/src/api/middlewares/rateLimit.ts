import { Request, Response } from "express";
import rateLimit from "express-rate-limit";
import { TOO_MANY_REQUESTS } from "http-status";
import { Errors } from "../errors/errors";
import { createError } from "../helpers/createError";
import { getClientIp } from "../utils/clientIp";

const handler = (_req: Request, res: Response) => {
  res.status(TOO_MANY_REQUESTS).json(createError(Errors.TOO_MANY_REQUESTS));
};

const build = (
  windowMs: number,
  limit: number,
  keyGenerator: (req: Request) => string = getClientIp,
) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    keyGenerator,
    handler,
    // Client IP is resolved from Cloudflare / X-Forwarded-For headers by
    // getClientIp, so express-rate-limit's own IP validations don't apply.
    validate: { xForwardedForHeader: false, keyGeneratorIpFallback: false },
  });

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

export const loginLimiter = build(15 * MINUTE, 10, (req) => {
  const callsign =
    typeof req.body?.callsign === "string"
      ? req.body.callsign.trim().toLowerCase()
      : "";
  return `${getClientIp(req)}|${callsign}`;
});

export const signupLimiter = build(HOUR, 20);
export const passwordResetLimiter = build(HOUR, 5);
export const publicMapLimiter = build(HOUR, 10);
export const apiLimiter = build(MINUTE, 600);
