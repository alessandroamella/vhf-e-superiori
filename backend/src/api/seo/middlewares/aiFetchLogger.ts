import { NextFunction, Request, Response } from "express";
import { logger } from "../../../shared/logger";

const AI_AGENTS = [
  "GPTBot",
  "ChatGPT-User",
  "OAI-SearchBot",
  "ClaudeBot",
  "Claude-User",
  "Claude-SearchBot",
  "anthropic-ai",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
  "Bytespider",
  "Amazonbot",
  "meta-externalagent",
  "cohere-ai",
  "DuckAssistBot",
  "MistralAI-User",
];

const AI_REFERERS = [
  "chatgpt.com",
  "chat.openai.com",
  "claude.ai",
  "perplexity.ai",
  "gemini.google.com",
  "copilot.microsoft.com",
];

const AI_KINDS = new Set(["md", "llms", "llms-full"]);

const header = (req: Request, name: string): string => {
  const v = req.headers[name];
  return (Array.isArray(v) ? v[0] : v) ?? "";
};

const hostOf = (url: string): string => {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return "";
  }
};

/** Logs requests (forwarded by the frontend server) coming from AI agents. */
export function aiFetchLogger(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  try {
    const ua = header(req, "x-seo-ua");
    const referer = hostOf(header(req, "x-seo-referer"));
    const kind = header(req, "x-seo-kind") || "unknown";
    const path = header(req, "x-seo-path") || req.originalUrl;
    const uaLower = ua.toLowerCase();
    const agent = AI_AGENTS.find((a) => uaLower.includes(a.toLowerCase()));
    const aiReferer = AI_REFERERS.some(
      (h) => referer === h || referer.endsWith(`.${h}`),
    );
    if (agent || aiReferer || AI_KINDS.has(kind)) {
      logger.info(
        `AI fetch kind=${kind} path=${path} agent=${agent ?? "unknown"} referer=${referer || "-"} ua=${ua.slice(0, 200)}`,
      );
    }
  } catch {
    // logging must never break the request
  }
  next();
}
