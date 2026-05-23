import { Hono } from "hono";
import { html } from "hono/html";
import { redis } from "../services/redis";
import { getUrl } from "../services/shortener";
import { logger } from "../utils/logger";
import { generateConfirmationPage } from "../views/confirmation";

export const redirectRoute = new Hono();

redirectRoute.get("/:code", async (c) => {
  const code = c.req.param("code");

  // Get URL from Redis
  const urlData = await getUrl(code);

  if (!urlData) {
    return c.json({ error: "Short link not found" }, 404);
  }

  // Increment click counter
  await redis.incr(`clicks:${code}`);

  // Log access
  const ip = c.req.header("X-Forwarded-For") || c.req.header("X-Real-IP") || "unknown";
  const userAgent = c.req.header("User-Agent") || "unknown";
  logger.access(code, ip, userAgent);

  // Return confirmation page
  const confirmationHtml = generateConfirmationPage(urlData.url);
  return c.html(confirmationHtml);
});
