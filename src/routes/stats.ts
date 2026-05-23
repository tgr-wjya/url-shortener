import { Hono } from "hono";
import { redis } from "../services/redis";
import { getUrl } from "../services/shortener";

export const statsRoute = new Hono();

statsRoute.get("/api/stats/:code", async (c) => {
  const code = c.req.param("code");

  const urlData = await getUrl(code);

  if (!urlData) {
    return c.json({ error: "Short link not found" }, 404);
  }

  const clicksStr = await redis.get(`clicks:${code}`);
  const clicks = clicksStr ? Number.parseInt(clicksStr, 10) : 0;

  return c.json({
    shortCode: code,
    destination: urlData.url,
    clicks,
    createdAt: urlData.createdAt,
  });
});
