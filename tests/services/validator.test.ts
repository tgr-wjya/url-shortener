import { describe, expect, test } from "bun:test";
import { validateUrl } from "../../src/services/validator";

describe("URL Validator", () => {
  describe("valid URLs", () => {
    test("accepts https URLs", () => {
      const result = validateUrl("https://example.com");
      expect(result.valid).toBe(true);
    });

    test("accepts http URLs", () => {
      const result = validateUrl("http://example.com");
      expect(result.valid).toBe(true);
    });

    test("accepts URLs with paths", () => {
      const result = validateUrl("https://example.com/path/to/page");
      expect(result.valid).toBe(true);
    });

    test("accepts URLs with query params", () => {
      const result = validateUrl("https://example.com?foo=bar&baz=qux");
      expect(result.valid).toBe(true);
    });
  });

  describe("invalid URLs", () => {
    test("rejects URLs without protocol", () => {
      const result = validateUrl("example.com");
      expect(result.valid).toBe(false);
      expect(result.error).toContain("http:// or https://");
    });

    test("rejects localhost", () => {
      const result = validateUrl("http://localhost:3000");
      expect(result.valid).toBe(false);
      expect(result.error).toContain("localhost");
    });

    test("rejects 127.0.0.1", () => {
      const result = validateUrl("http://127.0.0.1");
      expect(result.valid).toBe(false);
      expect(result.error).toContain("private");
    });

    test("rejects ::1 (IPv6 localhost)", () => {
      const result = validateUrl("http://[::1]");
      expect(result.valid).toBe(false);
      expect(result.error).toContain("private");
    });

    test("rejects private IP 10.x.x.x", () => {
      const result = validateUrl("http://10.0.0.1");
      expect(result.valid).toBe(false);
      expect(result.error).toContain("private");
    });

    test("rejects private IP 192.168.x.x", () => {
      const result = validateUrl("http://192.168.1.1");
      expect(result.valid).toBe(false);
      expect(result.error).toContain("private");
    });

    test("rejects private IP 172.16-31.x.x", () => {
      const result = validateUrl("http://172.16.0.1");
      expect(result.valid).toBe(false);
      expect(result.error).toContain("private");
    });

    test("rejects suspicious TLD .tk", () => {
      const result = validateUrl("http://example.tk");
      expect(result.valid).toBe(false);
      expect(result.error).toContain("suspicious");
    });

    test("rejects suspicious TLD .ml", () => {
      const result = validateUrl("http://example.ml");
      expect(result.valid).toBe(false);
      expect(result.error).toContain("suspicious");
    });

    test("rejects javascript: protocol", () => {
      const result = validateUrl("javascript:alert(1)");
      expect(result.valid).toBe(false);
      expect(result.error).toContain("http:// or https://");
    });

    test("rejects data: protocol", () => {
      const result = validateUrl("data:text/html,<script>alert(1)</script>");
      expect(result.valid).toBe(false);
      expect(result.error).toContain("http:// or https://");
    });

    test("rejects URLs over 2048 characters", () => {
      const longUrl = "https://example.com/" + "a".repeat(2050);
      const result = validateUrl(longUrl);
      expect(result.valid).toBe(false);
      expect(result.error).toContain("2048");
    });
  });
});
