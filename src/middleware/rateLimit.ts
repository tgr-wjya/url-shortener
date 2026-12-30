import type { Context, Next } from "hono";
import type { AppEnv } from "../types/env";

export function createRateLimitMiddleware(
  binding: "REDIRECT_LIMITER" | "PUBLIC_API_LIMITER",
  prefix: string,
) {
  return async (c: Context<AppEnv>, next: Next): Promise<Response | undefined> => {
    const limiter = c.env[binding];
    if (!limiter) {
      await next();
      return;
    }

    // Strictly use Cloudflare's authoritative client IP header (never spoofable X-Forwarded-For)
    const clientIp = c.req.header("CF-Connecting-IP") ?? "local";
    const { success } = await limiter.limit({ key: `${prefix}:${clientIp}` });

    if (!success) {
      console.warn(
        JSON.stringify({
          event: "rate_limited",
          bucket: prefix,
          path: c.req.path,
        }),
      );
      return c.json({ error: "Rate limit exceeded. Try again shortly." }, 429, {
        "Retry-After": "60",
      });
    }

    await next();
  };
}
