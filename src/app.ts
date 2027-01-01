import { OpenAPIHono } from "@hono/zod-openapi";
import { captureException } from "@sentry/cloudflare";
import { cors } from "hono/cors";
import { registerApiRoutes } from "./routes/api";
import { registerRedirectRoutes } from "./routes/redirects";
import { listDemoLinks } from "./services/linksRepo";
import type { AppEnv } from "./types/env";
import { CLIENT_APP_JS, renderHomePage } from "./views/home";
import { DOCS_HTML, FAVICON_SVG, ROBOTS_TXT } from "./views/static";

const DEFAULT_CSP =
  "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

const DOCS_CSP =
  "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; font-src 'self' data: https://cdn.jsdelivr.net https://fonts.scalar.com; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'";

export function createApp(): OpenAPIHono<AppEnv> {
  const app = new OpenAPIHono<AppEnv>({
    defaultHook: (result, c) => {
      if (!result.success) {
        const firstIssue = result.error.issues[0];
        const path = firstIssue?.path.join(".") || "body";
        return c.json(
          { error: `Invalid ${path}: ${firstIssue?.message ?? "validation failed"}` },
          400,
        );
      }
      return undefined;
    },
  });

  // Global CORS + security headers
  app.use(
    "*",
    cors({
      origin: [
        "https://tegarwk.dev",
        "https://s.tegarwk.dev",
        "http://localhost:8787",
        "http://localhost:3000",
      ],
      allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
      allowHeaders: ["Content-Type", "X-API-Key", "Authorization"],
    }),
  );

  app.use("*", async (c, next) => {
    await next();
    c.header("X-Content-Type-Options", "nosniff");
    c.header("X-Frame-Options", "DENY");
    c.header("Referrer-Policy", "no-referrer");
    c.header("Permissions-Policy", "geolocation=(), microphone=(), camera=()");
    if (!c.res.headers.has("Content-Security-Policy")) {
      c.header("Content-Security-Policy", DEFAULT_CSP);
    }
  });

  // Register OpenAPI security scheme
  app.openAPIRegistry.registerComponent("securitySchemes", "ApiKeyAuth", {
    type: "apiKey",
    in: "header",
    name: "X-API-Key",
  });

  // Static & UI routes
  app.get("/favicon.svg", (c) => {
    c.header("Cache-Control", "public, max-age=86400");
    return c.body(FAVICON_SVG, 200, { "Content-Type": "image/svg+xml; charset=utf-8" });
  });

  app.get("/robots.txt", (c) => {
    c.header("Cache-Control", "public, max-age=86400");
    return c.text(ROBOTS_TXT, 200);
  });

  app.get("/assets/app.js", (c) => {
    c.header("Cache-Control", "public, max-age=3600");
    return c.body(CLIENT_APP_JS, 200, {
      "Content-Type": "application/javascript; charset=utf-8",
    });
  });

  app.get("/", async (c) => {
    const publicHost = c.env.PUBLIC_HOST || "s.tegarwk.dev";
    const demos = await listDemoLinks(c.env.DB);
    return c.html(renderHomePage(demos, `https://${publicHost}`), 200);
  });

  app.doc31("/openapi.json", {
    openapi: "3.1.0",
    info: {
      title: "s.tegarwk.dev API",
      version: "2.0.0",
      description:
        "Hardened edge URL shortener, anti-phishing interstitial, privacy-safe analytics, and chaotic evil lengthener on Cloudflare Workers + Hono + D1.",
    },
    servers: [{ url: "https://s.tegarwk.dev", description: "Production" }],
  });

  app.get("/docs", (c) => {
    c.header("Content-Security-Policy", DOCS_CSP);
    return c.html(DOCS_HTML, 200);
  });

  // API routes (/health, /api/demo, /api/validate, /api/links*)
  registerApiRoutes(app);

  // Redirect routes (/evil/:code, /:code) — registered LAST so reserved paths never collide
  registerRedirectRoutes(app);

  app.notFound((c) => c.json({ error: "Not found." }, 404));

  app.onError((err, c) => {
    captureException(err);
    console.error(JSON.stringify({ event: "unhandled_error", message: err.message }));
    return c.json({ error: "Internal server error." }, 500);
  });

  return app;
}
