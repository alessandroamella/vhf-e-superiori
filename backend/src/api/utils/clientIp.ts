import type { Request } from "express";

/**
 * Returns the real client IP, preferring Cloudflare's header, then the first
 * entry of X-Forwarded-For, then Express' req.ip.
 */
export function getClientIp(req: Request): string {
  const cf = req.headers["cf-connecting-ip"];
  if (typeof cf === "string" && cf.trim()) return cf.trim();

  const xff = req.headers["x-forwarded-for"];
  const xffStr = Array.isArray(xff) ? xff[0] : xff;
  if (typeof xffStr === "string" && xffStr.trim()) {
    return xffStr.split(",")[0].trim();
  }

  return req.ip || req.socket?.remoteAddress || "unknown";
}
