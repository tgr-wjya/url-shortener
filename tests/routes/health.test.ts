import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { healthRoute } from "../../src/routes/health";

describe("Health Check Endpoint", () => {
  test("returns 200 with status ok", async () => {
    const app = new Hono();
    app.route("/", healthRoute);

    const res = await app.request("/health");

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("ok");
    expect(body.redis).toBe("connected");
    expect(body.timestamp).toBeTruthy();
  });
});
