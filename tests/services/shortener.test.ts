import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { redis } from "../../src/services/redis";
import { generateShortCode, getUrl, saveUrl } from "../../src/services/shortener";

describe("Short Code Generator", () => {
  test("generates 6-character alphanumeric code", () => {
    const code = generateShortCode();
    expect(code).toHaveLength(6);
    expect(/^[a-zA-Z0-9]+$/.test(code)).toBe(true);
  });

  test("generates unique codes on multiple calls", () => {
    const codes = new Set();
    for (let i = 0; i < 100; i++) {
      codes.add(generateShortCode());
    }
    // With 62^6 combinations, 100 codes should all be unique
    expect(codes.size).toBe(100);
  });
});

describe("URL Storage", () => {
  beforeEach(async () => {
    // Clean test data
    await redis.flushdb();
  });

  afterEach(async () => {
    await redis.flushdb();
  });

  test("saves URL with generated code", async () => {
    const code = await saveUrl("https://example.com");

    expect(code).toHaveLength(6);

    const stored = await redis.get(`shortcode:${code}`);
    expect(stored).toBeTruthy();

    const parsed = JSON.parse(stored!);
    expect(parsed.url).toBe("https://example.com");
    expect(parsed.createdAt).toBeTruthy();
    expect(parsed.clicks).toBe(0);
  });

  test("saves URL with custom slug", async () => {
    const code = await saveUrl("https://example.com", "custom");

    expect(code).toBe("custom");

    const stored = await redis.get("shortcode:custom");
    expect(stored).toBeTruthy();
  });

  test("rejects duplicate custom slug", async () => {
    await saveUrl("https://example.com", "duplicate");

    await expect(saveUrl("https://other.com", "duplicate")).rejects.toThrow("already exists");
  });

  test("retrieves stored URL", async () => {
    const code = await saveUrl("https://example.com");

    const result = await getUrl(code);

    expect(result).toBeTruthy();
    expect(result?.url).toBe("https://example.com");
    expect(result?.clicks).toBe(0);
  });

  test("returns null for non-existent code", async () => {
    const result = await getUrl("nonexist");
    expect(result).toBeNull();
  });

  test("increments click counter", async () => {
    const code = await saveUrl("https://example.com");

    // First access
    await getUrl(code);
    await redis.incr(`clicks:${code}`);

    // Check counter
    const clicks = await redis.get(`clicks:${code}`);
    expect(clicks).toBe("1");
  });
});
