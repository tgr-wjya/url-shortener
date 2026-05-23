import type { Context, Next } from "hono";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable is required");
}


export async function apiKeyAuth(c: Context, next: Next): Promise<Response | void> {
  const providedKey = c.req.header("X-API-Key");

  if (!providedKey) {
    return c.json({ error: "API key required" }, 401);
  }

  // Constant-time comparison to prevent timing attacks
  if (!timingSafeEqual(providedKey, API_KEY!)) {
    return c.json({ error: "Invalid API key" }, 401);
  }

  await next();
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }

  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }

  return result === 0;
}
