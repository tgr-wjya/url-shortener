import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { rateLimit } from "../../src/middleware/rateLimit";
import { redis } from "../../src/services/redis";

describe("Rate Limit Middleware", () => {
  beforeEach(async () => {
    await redis.flushdb();
  });

  afterEach(async () => {
    await redis.flushdb();
  });

  test("allows requests under limit", async () => {
    const app = new Hono();

    app.use("/test", rateLimit);
    app.get("/test", (c) => c.json({ success: true }));

    const res = await app.request("/test", {
      headers: { "X-Forwarded-For": "1.2.3.4" },
    });

    expect(res.status).toBe(200);
  });

  test("blocks requests over limit", async () => {
    const app = new Hono();

    app.use("/test", rateLimit);
    app.get("/test", (c) => c.json({ success: true }));

    const limit = Number.parseInt(process.env.RATE_LIMIT_MAX || "100");

    // Make limit requests
    for (let i = 0; i < limit; i++) {
      await app.request("/test", {
        headers: { "X-Forwarded-For": "1.2.3.4" },
      });
    }

    // Next request should be blocked
    const res = await app.request("/test", {
      headers: { "X-Forwarded-For": "1.2.3.4" },
    });

    expect(res.status).toBe(429);
    const body = await res.json();
    expect(body.error).toContain("Rate limit exceeded. Try again later.");

    const retryAfter = res.headers.get("Retry-After");
    expect(retryAfter).toBeTruthy();
  });

  test("uses X-Forwarded-For header for IP", async () => {
    const app = new Hono();

    app.use("/test", rateLimit);
    app.get("/test", (c) => c.json({ success: true }));

    // Different IPs should have separate limits
    await app.request("/test", {
      headers: { "X-Forwarded-For": "1.2.3.4" },
    });

    await app.request("/test", {
      headers: { "X-Forwarded-For": "5.6.7.8" },
    });

    const key1 = await redis.get("ratelimit:ip:1.2.3.4");
    const key2 = await redis.get("ratelimit:ip:5.6.7.8");

    expect(key1).toBe("1");
    expect(key2).toBe("1");
  });

  test("counter expires after window", async () => {
    const app = new Hono();

    app.use("/test", rateLimit);
    app.get("/test", (c) => c.json({ success: true }));

    await app.request("/test", {
      headers: { "X-Forwarded-For": "1.2.3.4" },
    });

    const ttl = await redis.ttl("ratelimit:ip:1.2.3.4");
    const window = Number.parseInt(process.env.RATE_LIMIT_WINDOW || "3600");

    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(window);
  });
});
