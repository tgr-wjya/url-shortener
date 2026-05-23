import { describe, test, expect } from "bun:test";
import { Hono } from "hono";
import { apiKeyAuth } from "../../src/middleware/auth";

describe("API Key Auth Middleware", () => {
  test("allows request with valid API key", async () => {
    const app = new Hono();

    app.use("/protected/*", apiKeyAuth);
    app.get("/protected/test", (c) => c.json({ success: true }));

    const res = await app.request("/protected/test", {
      headers: { "X-API-Key": process.env.API_KEY || "test-key" },
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
  });

  test("rejects request without API key", async () => {
    const app = new Hono();

    app.use("/protected/*", apiKeyAuth);
    app.get("/protected/test", (c) => c.json({ success: true }));

    const res = await app.request("/protected/test");

    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toContain("API key");
  });

  test("rejects request with invalid API key", async () => {
    const app = new Hono();

    app.use("/protected/*", apiKeyAuth);
    app.get("/protected/test", (c) => c.json({ success: true }));

    const res = await app.request("/protected/test", {
      headers: { "X-API-Key": "wrong-key" },
    });

    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toContain("Invalid");
  });
});
