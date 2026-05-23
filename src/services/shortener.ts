import { redis } from "./redis";

const CHARS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const CODE_LENGTH = 6;

export function generateShortCode(): string {
  const bytes = new Uint8Array(CODE_LENGTH);
  crypto.getRandomValues(bytes);

  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CHARS[bytes[i] % CHARS.length];
  }

  return code;
}

interface UrlData {
  url: string;
  createdAt: string;
  clicks: number;
}

export async function saveUrl(url: string, customSlug?: string): Promise<string> {
  let code = customSlug || generateShortCode();

  // Check if code exists
  const exists = await redis.exists(`shortcode:${code}`);
  if (exists) {
    if (customSlug) {
      throw new Error(`Custom slug '${customSlug}' already exists`);
    }

    // Retry with new code (max 3 attempts)
    let retries = 0;
    while (exists && retries < 3) {
      code = generateShortCode();
      const stillExists = await redis.exists(`shortcode:${code}`);
      if (!stillExists) break;
      retries++;
    }

    if (retries === 3) {
      throw new Error("Failed to generate unique short code after 3 attempts");
    }
  }

  const data: UrlData = {
    url,
    createdAt: new Date().toISOString(),
    clicks: 0,
  };

  await redis.set(`shortcode:${code}`, JSON.stringify(data));

  return code;
}

export async function getUrl(code: string): Promise<UrlData | null> {
  const data = await redis.get(`shortcode:${code}`);

  if (!data) return null;

  return JSON.parse(data);
}
