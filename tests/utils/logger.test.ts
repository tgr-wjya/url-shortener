import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { logger } from "../../src/utils/logger";

describe("Logger", () => {
  afterEach(() => {
    // Restore console methods after each test
  });

  test("logs CREATE event with correct format", () => {
    const consoleSpy = spyOn(console, "log");

    logger.create("abc123", "https://example.com");

    expect(consoleSpy).toHaveBeenCalledTimes(1);
    const call = consoleSpy.mock.calls[0][0];
    expect(call).toContain("[CREATE]");
    expect(call).toContain("code=abc123");
    expect(call).toContain("url=https://example.com");

    consoleSpy.mockRestore();
  });

  test("logs ACCESS event with IP and user agent", () => {
    const consoleSpy = spyOn(console, "log");

    logger.access("abc123", "1.2.3.4", "Mozilla/5.0");

    expect(consoleSpy).toHaveBeenCalledTimes(1);
    const call = consoleSpy.mock.calls[0][0];
    expect(call).toContain("[ACCESS]");
    expect(call).toContain("code=abc123");
    expect(call).toContain("ip=1.2.3.4");
    expect(call).toContain("ua=Mozilla/5.0");

    consoleSpy.mockRestore();
  });

  test("logs RATELIMIT event", () => {
    const consoleSpy = spyOn(console, "log");

    logger.rateLimit("1.2.3.4", "/abc123");

    expect(consoleSpy).toHaveBeenCalledTimes(1);
    const call = consoleSpy.mock.calls[0][0];
    expect(call).toContain("[RATELIMIT]");
    expect(call).toContain("ip=1.2.3.4");
    expect(call).toContain("endpoint=/abc123");

    consoleSpy.mockRestore();
  });

  test("logs ERROR event with message", () => {
    const consoleSpy = spyOn(console, "error");

    logger.error("Something went wrong");

    expect(consoleSpy).toHaveBeenCalledTimes(1);
    const call = consoleSpy.mock.calls[0][0];
    expect(call).toContain("[ERROR]");
    expect(call).toContain("Something went wrong");

    consoleSpy.mockRestore();
  });
});
