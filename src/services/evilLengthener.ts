import { redis } from "./redis";

const CHARS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const CODE_LENGTH = 6;

export function generateEvilCode(): string {
  const bytes = new Uint8Array(CODE_LENGTH);
  crypto.getRandomValues(bytes);

  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CHARS[bytes[i] % CHARS.length];
  }

  return code;
}

interface EvilUrlData {
  url: string;
  createdAt: string;
  clicks: number;
}

export async function saveEvilUrl(url: string, customSlug?: string): Promise<string> {
  let code = customSlug || generateEvilCode();

  let exists = await redis.exists(`evil:shortcode:${code}`);
  if (exists) {
    if (customSlug) {
      throw new Error(`Custom slug '${customSlug}' already exists`);
    }

    let retries = 0;
    while (exists && retries < 5) {
      code = generateEvilCode();
      const stillExists = await redis.exists(`evil:shortcode:${code}`);
      if (!stillExists) {
        exists = false;
        break;
      }
      retries++;
    }

    if (exists) {
      throw new Error("Failed to generate unique short code after retries");
    }
  }

  const data: EvilUrlData = {
    url,
    createdAt: new Date().toISOString(),
    clicks: 0,
  };

  await redis.set(`evil:shortcode:${code}`, JSON.stringify(data));

  return code;
}

export async function getEvilUrl(code: string): Promise<EvilUrlData | null> {
  const data = await redis.get(`evil:shortcode:${code}`);
  if (!data) return null;
  return JSON.parse(data) as EvilUrlData;
}
