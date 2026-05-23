import { Hono } from "hono";
import { redis } from "../services/redis";

export const healthRoute = new Hono();

healthRoute.get("/health", async (c) => {
  try {
    await redis.ping();

    return c.json({
      status: "ok",
      redis: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return c.json(
      {
        status: "error",
        redis: "disconnected",
        timestamp: new Date().toISOString(),
      },
      503,
    );
  }
});
