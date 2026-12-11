// LLM / social readiness for the SPA.
//
// - `/llms.txt`, `/llms-full.txt`, `/sitemap.xml` are proxied from the backend (`/api/seo/*`).
// - Every content page `/path` also exists as Markdown at `/path.md` (`/index.md` for the root).
// - `Accept: text/markdown` on the HTML URL returns the same Markdown (content negotiation,
//   with `Vary: Accept` and `Link` headers pointing at the other representation).
// - HTML responses get per-page title / description / Open Graph / Twitter tags injected
//   server side, because social crawlers (WhatsApp, Facebook, Telegram...) don't run JS.

const BACKEND_URL = (
  process.env.BACKEND_URL || "http://localhost:6961/api"
).replace(/\/+$/, "");
const FETCH_TIMEOUT_MS = 2000;
const CACHE_TTL_MS = 60 * 1000;
const CACHE_MAX_ENTRIES = 500;

const PASSTHROUGH = {
  "/llms.txt": "llms",
  "/llms-full.txt": "llms-full",
  "/sitemap.xml": "sitemap",
};

/** @type {Map<string, { at: number, page: object | null }>} */
const pageCache = new Map();

function seoHeaders(req, path, kind) {
  return {
    "x-seo-ua": String(req.get("user-agent") || "").slice(0, 500),
    "x-seo-referer": String(req.get("referer") || "").slice(0, 500),
    "x-seo-path": path,
    "x-seo-kind": kind,
  };
}

async function backendFetch(url, headers) {
  return fetch(url, {
    headers,
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
}

/**
 * Fetches `{ title, description, image?, type, canonical, markdown }` for a pathname,
 * or `null` if the backend has no page for it (or is unreachable).
 */
async function getPage(req, path, kind) {
  const cached = pageCache.get(path);
  const now = Date.now();
  const fresh = cached && now - cached.at < CACHE_TTL_MS;
  // Even on a cache hit, ping the backend for AI-traffic logging on md fetches;
  // HTML hits are only logged on cache miss (cheap enough, avoids a request per view).
  if (fresh && kind === "html") return cached.page;

  let page = null;
  try {
    const res = await backendFetch(
      `${BACKEND_URL}/seo/page?path=${encodeURIComponent(path)}`,
      seoHeaders(req, path, kind),
    );
    if (res.ok) page = await res.json();
  } catch (err) {
    if (fresh) return cached.page;
    console.error(`[seo] page fetch failed for ${path}:`, err.message);
    return null;
  }

  if (pageCache.size >= CACHE_MAX_ENTRIES) {
    pageCache.delete(pageCache.keys().next().value);
  }
  pageCache.set(path, { at: now, page });
  return page;
}

/**
 * Parses an Accept header and returns the effective q-value for a media type,
 * using the most specific matching range (exact > type/* > *\/*).
 */
function parseAccept(header) {
  return String(header)
    .split(",")
    .map((part) => {
      const [range, ...params] = part.trim().split(";");
      let q = 1;
      for (const p of params) {
        const [k, v] = p.trim().split("=");
        if (k === "q") {
          const n = Number.parseFloat(v);
          q = Number.isFinite(n) ? n : 0;
        }
      }
      return { range: range.trim().toLowerCase(), q };
    })
    .filter((r) => r.range);
}

function qFor(ranges, type) {
  const [main] = type.split("/");
  let best = null;
  for (const r of ranges) {
    let specificity = -1;
    if (r.range === type) specificity = 2;
    else if (r.range === `${main}/*`) specificity = 1;
    else if (r.range === "*/*") specificity = 0;
    if (specificity >= 0 && (!best || specificity > best.specificity)) {
      best = { specificity, q: r.q };
    }
  }
  return best ? best.q : 0;
}

/** @returns {"markdown" | "html" | null} null = 406 */
export function negotiate(acceptHeader) {
  if (!acceptHeader || !acceptHeader.trim()) return "html";
  const ranges = parseAccept(acceptHeader);
  const htmlQ = qFor(ranges, "text/html");
  const mdQ = qFor(ranges, "text/markdown");
  // Ties go to Markdown only if the client explicitly named text/markdown,
  // so a browser's `*/*` doesn't flip to Markdown.
  const explicitMd = ranges.some((r) => r.range === "text/markdown" && r.q > 0);
  if (explicitMd && mdQ > 0 && mdQ >= htmlQ) return "markdown";
  if (htmlQ > 0) return "html";
  if (mdQ > 0) return "markdown";
  return null;
}

function mdPathFor(path) {
  return path === "/" ? "/index.md" : `${path}.md`;
}

function sendMarkdown(res, page, htmlPath) {
  res.set({
    "Content-Type": "text/markdown; charset=utf-8",
    Vary: "Accept",
    Link: `<${htmlPath}>; rel="alternate"; type="text/html"`,
    "Cache-Control": "public, max-age=60",
    "X-Robots-Tag": "noindex",
  });
  res.send(page.markdown);
}

function normalizePath(path) {
  if (path.length > 1 && path.endsWith("/")) return path.replace(/\/+$/, "");
  return path;
}

export function seoMiddleware() {
  return async (req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    const path = req.path;
    if (path.startsWith("/api/") || path === "/api") return next();

    try {
      // llms.txt, llms-full.txt, sitemap.xml
      const kind = PASSTHROUGH[path];
      if (kind) {
        const upstream = await backendFetch(
          `${BACKEND_URL}/seo/${path.slice(1)}`,
          seoHeaders(req, path, kind),
        );
        res.status(upstream.status);
        for (const h of ["content-type", "cache-control"]) {
          const v = upstream.headers.get(h);
          if (v) res.set(h, v);
        }
        return res.send(await upstream.text());
      }

      // Explicit Markdown URL: /foo.md, /index.md
      if (path.endsWith(".md")) {
        let htmlPath = normalizePath(path.slice(0, -3));
        if (htmlPath === "/index") htmlPath = "/";
        const page = await getPage(req, htmlPath, "md");
        if (!page) {
          return res
            .status(404)
            .type("text/plain")
            .send("Pagina non trovata / Not found");
        }
        return sendMarkdown(res, page, htmlPath);
      }

      // Static assets and anything with an extension: not ours.
      if (/\.[a-z0-9]+$/i.test(path)) return next();

      const htmlPath = normalizePath(path);
      const wants = negotiate(req.get("accept"));
      res.vary("Accept");

      if (wants === "markdown") {
        const page = await getPage(req, htmlPath, "md");
        if (page) return sendMarkdown(res, page, htmlPath);
        // No Markdown for this page: fall back to HTML if the client accepts it.
        const ranges = parseAccept(req.get("accept"));
        if (qFor(ranges, "text/html") <= 0) {
          return res.status(406).type("text/plain").send("Not Acceptable");
        }
      } else if (wants === null) {
        return res
          .status(406)
          .type("text/plain")
          .send(
            "Not Acceptable: this resource is available as text/html or text/markdown",
          );
      }

      const page = await getPage(req, htmlPath, "html");
      if (page) {
        res.locals.seoPage = page;
        res.locals.seoMdPath = mdPathFor(htmlPath);
        res.set(
          "Link",
          `<${res.locals.seoMdPath}>; rel="alternate"; type="text/markdown"`,
        );
      }
      return next();
    } catch (err) {
      console.error("[seo] middleware error:", err);
      return next();
    }
  };
}

function escapeAttr(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

const STRIP_RE =
  /<title>[\s\S]*?<\/title>|<meta\s+(?:name|property)="(?:title|description|og:[^"]+|twitter:[^"]+)"[\s\S]*?\/?>|<link\s+rel="canonical"[\s\S]*?\/?>/g;

/** vite-express `transformer`: injects per-page meta into index.html. */
export function transformHtml(html, req) {
  const page = req.res?.locals?.seoPage;
  if (!page) return html;

  const mdPath = req.res.locals.seoMdPath;
  const canonical = page.canonical;
  const mdUrl = new URL(mdPath, canonical).href;
  const title = escapeAttr(page.title);
  const description = escapeAttr(page.description || "");
  const image = page.image ? escapeAttr(page.image) : null;
  const ogType = page.type === "article" ? "article" : "website";

  const tags = [
    `<title>${title}</title>`,
    `<meta name="title" content="${title}" />`,
    `<meta name="description" content="${description}" />`,
    `<link rel="canonical" href="${escapeAttr(canonical)}" />`,
    `<link rel="alternate" type="text/markdown" href="${escapeAttr(mdPath)}" />`,
    `<meta property="og:site_name" content="VHF e Superiori" />`,
    `<meta property="og:locale" content="it_IT" />`,
    `<meta property="og:type" content="${ogType}" />`,
    `<meta property="og:url" content="${escapeAttr(canonical)}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    image && `<meta property="og:image" content="${image}" />`,
    image && page.imageWidth && `<meta property="og:image:width" content="${Number(page.imageWidth)}" />`,
    image && page.imageHeight && `<meta property="og:image:height" content="${Number(page.imageHeight)}" />`,
    image && `<meta property="og:image:alt" content="${page.imageAlt ? escapeAttr(page.imageAlt) : title}" />`,
    `<meta name="twitter:card" content="${image ? "summary_large_image" : "summary"}" />`,
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${description}" />`,
    image && `<meta name="twitter:image" content="${image}" />`,
    image && `<meta name="twitter:image:alt" content="${page.imageAlt ? escapeAttr(page.imageAlt) : title}" />`,
  ]
    .filter(Boolean)
    .join("\n  ");

  // Visually hidden, hidden from screen readers: a pointer for LLMs that get the
  // HTML pasted by a user (they don't run JS, so #root is empty for them).
  const pointer = `<div aria-hidden="true" style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap">Una versione Markdown di questa pagina è disponibile a ${escapeAttr(mdUrl)} (A Markdown version of this page is available at ${escapeAttr(mdUrl)})</div>`;

  return html
    .replace(STRIP_RE, "")
    .replace(/\n(?:[ \t]*\n){2,}/g, "\n\n")
    .replace("</head>", `  ${tags}\n</head>`)
    .replace(/<body([^>]*)>/, `<body$1>\n  ${pointer}`);
}
