import "dotenv/config";
import express from "express";
import helmet from "helmet";
import permissionsPolicy from "permissions-policy";
import ViteExpress from "vite-express";
import { seoMiddleware, transformHtml } from "./seo.js";

const app = express();
ViteExpress.config({
  mode: "production",
  transformer: transformHtml,
});

const port = Number(process.env.PORT);

if (!port) {
  throw new Error("PORT environment variable is required");
}

console.log("NODE_ENV:", process.env.NODE_ENV);
console.log("PORT:", port);

// Secure the app with Helmet and configure Content Security Policy
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          "'unsafe-eval'",
          "'unsafe-inline'",
          "https://maps.googleapis.com",
          "https://maps.gstatic.com",
          "https://www.googletagmanager.com",
          "https://challenges.cloudflare.com",
          "https://www.google-analytics.com",
        ],
        styleSrc: [
          "'self'",
          "'unsafe-inline'",
          "https://fonts.googleapis.com",
          "https://maps.googleapis.com",
          "https://maps.gstatic.com",
        ],
        imgSrc: ["*", "data:", "blob:"],
        connectSrc: [
          "'self'",
          "https://maps.googleapis.com",
          "https://*.googleapis.com",
          "https://www.googletagmanager.com",
          "https://*.google-analytics.com",
          "blob:",
        ],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        objectSrc: ["'none'"],
        frameSrc: [
          "'self'",
          "https://challenges.cloudflare.com",
          "https://www.paypal.com",
          "https://vhfesuperiori.s3.eu-central-1.amazonaws.com",
          "https://vhfesuperiori.s3.amazonaws.com",
        ],
        formAction: ["'self'", "https://www.paypal.com"],
        workerSrc: ["'self'", "blob:"],
        childSrc: [
          "'self'",
          "https://challenges.cloudflare.com",
          "https://www.paypal.com",
          "https://vhfesuperiori.s3.eu-central-1.amazonaws.com",
          "https://vhfesuperiori.s3.amazonaws.com",
        ],
        mediaSrc: [
          "'self'",
          "https://vhfesuperiori.s3.eu-central-1.amazonaws.com",
          "https://vhfesuperiori.s3.amazonaws.com",
          "blob:",
        ],
      },
    },
  }),
);
app.use(
  permissionsPolicy({
    features: {
      fullscreen: ["self"],
      payment: [],
      syncXhr: [],
    },
  }),
);

// LLM-readable Markdown, llms.txt, sitemap.xml, per-page social meta (see seo.js)
app.use(seoMiddleware());

// Serve public directory
// const publicDir = join(process.cwd(), "public");
// console.log("Serving static files from:", publicDir);
// app.use(express.static(publicDir));

ViteExpress.listen(app, port, () => {
  console.log(`Server is running on port ${port}`);
});
