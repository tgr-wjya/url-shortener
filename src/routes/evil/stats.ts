import { Hono } from "hono";
import { redis } from "../../services/redis";
import { getEvilUrl } from "../../services/evilLengthener";

export const evilStatsRoute = new Hono();

evilStatsRoute.get("/evil/trust-me-bro/:code", async (c) => {
  const code = c.req.param("code");

  const urlData = await getEvilUrl(code);
  if (!urlData) {
    return c.json({ error: "Evil link not found" }, 404);
  }

  const clicksStr = await redis.get(`evil:clicks:${code}`);
  const clicks = clicksStr ? Number.parseInt(clicksStr, 10) : 0;

  const host = c.req.header("host") || "tegarwk.dev";
  const evilUrl = `https://${host}/evil/${code}`;

  return c.json({
    shortCode: code,
    evilUrl,
    destination: urlData.url,
    clicks,
    createdAt: urlData.createdAt,
  });
});
