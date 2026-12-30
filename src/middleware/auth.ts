import type { Context, Next } from "hono";
import type { AppEnv } from "../types/env";

async function sha256Bytes(value: string): Promise<Uint8Array> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return new Uint8Array(digest);
}

export async function timingSafeEqualStrings(a: string, b: string): Promise<boolean> {
  const [hashA, hashB] = await Promise.all([sha256Bytes(a), sha256Bytes(b)]);
  return crypto.subtle.timingSafeEqual(hashA, hashB);
}

export async function apiKeyAuth(c: Context<AppEnv>, next: Next): Promise<Response | undefined> {
  const expected = c.env.API_KEY;
  if (!expected || expected.trim() === "") {
    return c.json({ error: "API authentication is not configured." }, 503);
  }

  const headerKey = c.req.header("X-API-Key");
  const authHeader = c.req.header("Authorization");
  const bearerKey = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : undefined;
  const provided = headerKey ?? bearerKey;

  if (!provided) {
    return c.json({ error: "API key required via X-API-Key header." }, 401);
  }

  const valid = await timingSafeEqualStrings(provided, expected);
  if (!valid) {
    return c.json({ error: "Invalid API key." }, 401);
  }

  await next();
}
