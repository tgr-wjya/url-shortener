import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger as honoLogger } from "hono/logger";
import { apiKeyAuth } from "./middleware/auth";
import { rateLimit } from "./middleware/rateLimit";
import { healthRoute } from "./routes/health";
import { redirectRoute } from "./routes/redirect";
import { shortenRoute } from "./routes/shorten";
import { statsRoute } from "./routes/stats";
import { lengthenRoute } from "./routes/evil/lengthen";
import { evilRedirectRoute } from "./routes/evil/redirect";
import { evilStatsRoute } from "./routes/evil/stats";

const app = new Hono();

// Global middleware
app.use("*", honoLogger());
app.use(
  "*",
  cors({
    origin: ["https://tegarwk.dev", "http://localhost:3000"],
    allowMethods: ["GET", "POST", "OPTIONS"],
    allowHeaders: ["Content-Type", "X-API-Key"],
  }),
);

// Security headers
app.use("*", async (c, next) => {
  await next();
  c.header("X-Content-Type-Options", "nosniff");
  c.header("X-Frame-Options", "DENY");
  c.header("X-XSS-Protection", "1; mode=block");
});

// Health check (no auth, no rate limit)
app.route("/", healthRoute);

// API routes (auth required, no rate limit)
app.use("/api/*", apiKeyAuth);
app.route("/", shortenRoute);
app.route("/", statsRoute);

// Evil API routes (auth required, no rate limit)
app.use("/evil/*", apiKeyAuth);
app.route("/", lengthenRoute);
app.route("/", evilStatsRoute);

// Redirect routes (no auth, rate limit enabled)
app.use("/:code", rateLimit);
app.route("/", redirectRoute);

// Evil redirect routes (no auth, rate limit enabled)
app.use("/evil/:code", rateLimit);
app.route("/", evilRedirectRoute);

// 404 handler
app.notFound((c) => {
  return c.json({ error: "Not found" }, 404);
});

// Error handler
app.onError((err, c) => {
  console.error("[ERROR]", err);
  return c.json({ error: "Internal server error" }, 500);
});

const port = Number.parseInt(process.env.PORT || "3000", 10);

console.log(`🚀 Server running on http://localhost:${port}`);

export default {
  port,
  fetch: app.fetch,
};
