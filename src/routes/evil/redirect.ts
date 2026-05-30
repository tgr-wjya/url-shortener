import { Hono } from "hono";
import { getEvilUrl } from "../../services/evilLengthener";
import { redis } from "../../services/redis";
import { logger } from "../../utils/logger";
import { generateConfirmationPage } from "../../views/confirmation";

export const evilRedirectRoute = new Hono();

evilRedirectRoute.get("/evil/:code", async (c) => {
  const code = c.req.param("code");

  const urlData = await getEvilUrl(code);

  if (!urlData) {
    return c.json({ error: "Evil link not found" }, 404);
  }

  await redis.incr(`evil:clicks:${code}`);

  const ip = c.req.header("X-Forwarded-For") || c.req.header("X-Real-IP") || "unknown";
  const userAgent = c.req.header("User-Agent") || "unknown";
  logger.access(code, ip, userAgent);

  const confirmationHtml = generateConfirmationPage(urlData.url);
  return c.html(confirmationHtml);
});
