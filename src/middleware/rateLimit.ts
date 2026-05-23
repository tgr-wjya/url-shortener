import type { Context, Next } from "hono";
import { redis } from "../services/redis";
import { logger } from "../utils/logger";

const RATE_LIMIT_MAX = Number.parseInt(process.env.RATE_LIMIT_MAX || "100");
const RATE_LIMIT_WINDOW = Number.parseInt(process.env.RATE_LIMIT_WINDOW || "3600");

export async function rateLimit(c: Context, next: Next): Promise<Response | void> {
  const ip = c.req.header("X-Forwarded-For") || c.req.header("X-Real-IP") || "unknown";
  const key = `ratelimit:ip:${ip}`;

  const current = await redis.incr(key);

  if (current === 1) {
    // First request, set expiration
    await redis.expire(key, RATE_LIMIT_WINDOW);
  }

  if (current > RATE_LIMIT_MAX) {
    logger.rateLimit(ip, c.req.path);

    const ttl = await redis.ttl(key);

    return c.json(
      { error: "Rate limit exceeded. Try again later." },
      429,
      { "Retry-After": ttl.toString() }
    );
  }

  await next();
}
