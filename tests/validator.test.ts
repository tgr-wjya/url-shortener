import { describe, expect, it } from "vitest";
import { generateCode } from "../src/services/codeGen";
import { buildEvilUrl, generateTrackingParams } from "../src/services/evilParams";
import { validateSlug, validateUrl } from "../src/services/validator";

describe("validateUrl", () => {
  it("accepts clean public https URLs", () => {
    const res = validateUrl("https://edutransit.tegarwk.dev/explorer?tab=map");
    expect(res.valid).toBe(true);
    expect(res.normalizedUrl).toBe("https://edutransit.tegarwk.dev/explorer?tab=map");
    expect(res.warnings).toEqual([]);
  });

  it("warns on unencrypted http and punycode IDN hostnames", () => {
    const httpRes = validateUrl("http://example.com/docs");
    expect(httpRes.valid).toBe(true);
    expect(httpRes.warnings.some((w) => w.includes("unencrypted HTTP"))).toBe(true);

    const idnRes = validateUrl("https://xn--pple-43d.com/login");
    expect(idnRes.valid).toBe(true);
    expect(idnRes.parsed?.hasPunycode).toBe(true);
    expect(idnRes.warnings.some((w) => w.includes("punycode"))).toBe(true);
  });

  it("blocks non-http schemes, embedded credentials, and oversize URLs", () => {
    expect(validateUrl("javascript:alert(1)").valid).toBe(false);
    expect(validateUrl("data:text/html,<script>alert(1)</script>").valid).toBe(false);
    expect(validateUrl("ftp://example.com/file").valid).toBe(false);
    expect(validateUrl("https://user:pass@example.com/").valid).toBe(false);
    expect(validateUrl(`https://example.com/${"a".repeat(2050)}`).valid).toBe(false);
  });

  it("blocks localhost, private IPv4/IPv6, cloud metadata, and numeric IP tricks", () => {
    const blocked = [
      "http://localhost:3000/secret",
      "http://sub.localhost/test",
      "http://printer.local/",
      "http://db.internal/",
      "http://intranet/admin",
      "http://127.0.0.1/admin",
      "http://0.0.0.0/",
      "http://10.0.0.1/",
      "http://172.16.5.4/",
      "http://192.168.1.1/",
      "http://100.64.0.1/",
      "http://169.254.169.254/latest/meta-data/",
      "http://0x7f000001/",
      "http://2130706433/",
      "http://[::1]/",
      "http://[::ffff:127.0.0.1]/",
      "http://[fe80::1]/",
      "http://[fc00::1]/",
    ];
    for (const url of blocked) {
      expect(validateUrl(url).valid, `expected blocked: ${url}`).toBe(false);
    }
  });

  it("blocks self-redirect loops and suspicious TLDs", () => {
    expect(validateUrl("https://s.tegarwk.dev/abc", "s.tegarwk.dev").valid).toBe(false);
    expect(validateUrl("https://sub.s.tegarwk.dev/abc", "s.tegarwk.dev").valid).toBe(false);
    expect(validateUrl("https://free-prize.tk/claim").valid).toBe(false);
    expect(validateUrl("https://login-bank.gq/").valid).toBe(false);
  });
});

describe("validateSlug & generators", () => {
  it("validates slugs and blocks reserved route names", () => {
    expect(validateSlug("my-slug_1").valid).toBe(true);
    expect(validateSlug("ab").valid).toBe(false);
    expect(validateSlug("bad/slug").valid).toBe(false);
    expect(validateSlug("api").valid).toBe(false);
    expect(validateSlug("evil").valid).toBe(false);
    expect(validateSlug("docs").valid).toBe(false);
    expect(validateSlug("health").valid).toBe(false);
  });

  it("generates unbiased base62 codes and evil URLs", () => {
    const code = generateCode(7);
    expect(code).toMatch(/^[a-zA-Z0-9]{7}$/);

    const params = generateTrackingParams(25);
    expect(params).toHaveLength(25);

    const evil = buildEvilUrl("https://s.tegarwk.dev", "demo123", 15);
    expect(evil.startsWith("https://s.tegarwk.dev/evil/demo123?")).toBe(true);
  });
});
