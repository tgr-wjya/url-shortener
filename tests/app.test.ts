import {
  applyD1Migrations,
  createExecutionContext,
  env,
  waitOnExecutionContext,
} from "cloudflare:test";
import { beforeAll, describe, expect, it } from "vitest";
import app from "../src/index";
import type { AppBindings } from "../src/types/env";

interface TestEnv extends AppBindings {
  TEST_MIGRATIONS: Parameters<typeof applyD1Migrations>[1];
}

const testEnv = env as unknown as TestEnv;
const API_KEY = "test-secret-api-key-for-vitest";

async function req(
  path: string,
  init?: RequestInit,
  customEnv?: Partial<AppBindings>,
): Promise<Response> {
  const ctx = createExecutionContext();
  const request = new Request(`https://s.tegarwk.dev${path}`, init);
  const res = await app.fetch(
    request as Parameters<typeof app.fetch>[0],
    { ...testEnv, ...customEnv },
    ctx,
  );
  await waitOnExecutionContext(ctx);
  return res;
}

describe("s.tegarwk.dev Worker + D1 integration", () => {
  beforeAll(async () => {
    await applyD1Migrations(testEnv.DB, testEnv.TEST_MIGRATIONS);
  });

  it("serves health, home SSR, docs, and OpenAPI 3.1 spec", async () => {
    const health = await req("/health");
    expect(health.status).toBe(200);
    expect(await health.json()).toEqual({ status: "ok", db: "connected" });

    const home = await req("/");
    expect(home.status).toBe(200);
    const homeHtml = await home.text();
    expect(homeHtml).toContain("s.tegarwk.dev");
    expect(homeHtml).toContain("made with ◉‿◉");
    expect(homeHtml).toContain("/gis");

    const spec = await req("/openapi.json");
    expect(spec.status).toBe(200);
    const specJson = (await spec.json()) as { openapi: string; paths: Record<string, unknown> };
    expect(specJson.openapi).toBe("3.1.0");
    expect(specJson.paths["/api/links"]).toBeDefined();

    const docs = await req("/docs");
    expect(docs.status).toBe(200);
    expect(await docs.text()).toContain("@scalar/api-reference");
  });

  it("exposes curated demo links and read-only public validator", async () => {
    const demo = await req("/api/demo");
    expect(demo.status).toBe(200);
    const demoJson = (await demo.json()) as { items: Array<{ code: string }> };
    expect(demoJson.items.map((i) => i.code)).toContain("gis");
    expect(demoJson.items.map((i) => i.code)).toContain("sketchy");

    const validRes = await req("/api/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "https://example.com/hello" }),
    });
    expect(validRes.status).toBe(200);
    const validData = (await validRes.json()) as { valid: boolean; evilPreviewUrl: string };
    expect(validData.valid).toBe(true);
    expect(validData.evilPreviewUrl).toContain("https://s.tegarwk.dev/evil/preview?");

    const ssrfRes = await req("/api/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "http://169.254.169.254/latest/meta-data/" }),
    });
    expect(ssrfRes.status).toBe(400);
  });

  it("enforces owner X-API-Key auth and fails closed when unconfigured", async () => {
    expect((await req("/api/links")).status).toBe(401);
    expect((await req("/api/links", { headers: { "X-API-Key": "wrong-key" } })).status).toBe(401);
    expect(
      (await req("/api/links", { headers: { "X-API-Key": API_KEY } }, { API_KEY: "" })).status,
    ).toBe(503);

    const okBearer = await req("/api/links", {
      headers: { Authorization: `Bearer ${API_KEY}` },
    });
    expect(okBearer.status).toBe(200);
  });

  it("creates, redirects, tracks analytics via waitUntil, disables, and deletes links", async () => {
    // Create direct short link
    const createRes = await req("/api/links", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Key": API_KEY },
      body: JSON.stringify({
        url: "https://github.com/tgr-wjya/timers",
        mode: "short",
        customSlug: "timers-cli",
        redirectMode: "direct",
      }),
    });
    expect(createRes.status).toBe(201);

    // Duplicate slug -> 409 Conflict
    const dupRes = await req("/api/links", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Key": API_KEY },
      body: JSON.stringify({
        url: "https://example.com/",
        mode: "short",
        customSlug: "timers-cli",
      }),
    });
    expect(dupRes.status).toBe(409);

    // Direct 302 redirect (public, no API key)
    const redir = await req("/timers-cli", {
      headers: {
        Referer: "https://tegarwk.dev/projects/timers?token=secret-ignored",
        "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) Firefox/130.0",
      },
    });
    expect(redir.status).toBe(302);
    expect(redir.headers.get("Location")).toBe("https://github.com/tgr-wjya/timers");

    // Verify stats recorded privacy-safe click event (referer host only, no query token!)
    const statsRes = await req("/api/links/timers-cli/stats", {
      headers: { "X-API-Key": API_KEY },
    });
    expect(statsRes.status).toBe(200);
    const stats = (await statsRes.json()) as {
      link: { clicks: number };
      topReferers: Array<{ refererHost: string; count: number }>;
      deviceBreakdown: Array<{ deviceClass: string; count: number }>;
    };
    expect(stats.link.clicks).toBe(1);
    expect(stats.topReferers[0]?.refererHost).toBe("tegarwk.dev");
    expect(stats.deviceBreakdown[0]?.deviceClass).toBe("desktop");

    // Disable link -> 410 Gone
    const patchRes = await req("/api/links/timers-cli", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "X-API-Key": API_KEY },
      body: JSON.stringify({ disabled: true }),
    });
    expect(patchRes.status).toBe(200);
    expect((await req("/timers-cli")).status).toBe(410);

    // Delete link -> 200, then 404
    const delRes = await req("/api/links/timers-cli", {
      method: "DELETE",
      headers: { "X-API-Key": API_KEY },
    });
    expect(delRes.status).toBe(200);
    expect((await req("/timers-cli")).status).toBe(404);
  });

  it("blocks stored XSS on interstitial and serves /evil/:code without requiring API key", async () => {
    const xssTarget =
      'https://example.com/?q=</script><script>alert(1)</script>&x="><img src=x onerror=alert(1)>';

    const createEvil = await req("/api/links", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Key": API_KEY },
      body: JSON.stringify({
        url: xssTarget,
        mode: "evil",
        customSlug: "xss-test",
        redirectMode: "direct", // must be forced to interstitial for evil links
      }),
    });
    expect(createEvil.status).toBe(201);
    const created = (await createEvil.json()) as {
      link: { redirectMode: string };
      evilUrl: string;
    };
    expect(created.link.redirectMode).toBe("interstitial");
    expect(created.evilUrl).toContain("/evil/xss-test?");

    // Public visit to /evil/xss-test must NOT require X-API-Key
    const pageRes = await req("/evil/xss-test?utm_source=dark_web&free_money=YES");
    expect(pageRes.status).toBe(200);
    expect(pageRes.headers.get("Content-Security-Policy")).toContain("default-src 'none'");
    const body = await pageRes.text();
    expect(body).not.toContain("<script");
    expect(body).not.toContain("<img src=x");
    expect(body).toContain("evil lengthener mode");
    expect(body).toContain("proceed to example.com");
  });

  it("returns 410 for expired links and 429 when rate limiter rejects", async () => {
    const createRes = await req("/api/links", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Key": API_KEY },
      body: JSON.stringify({
        url: "https://example.com/temp",
        mode: "short",
        customSlug: "expired-slug",
      }),
    });
    expect(createRes.status).toBe(201);

    await req("/api/links/expired-slug", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "X-API-Key": API_KEY },
      body: JSON.stringify({ expiresAt: "2020-01-01T00:00:00.000Z" }),
    });
    expect((await req("/expired-slug")).status).toBe(410);

    // Simulate rate limit rejection using CF-Connecting-IP (ignoring spoofed X-Forwarded-For)
    let seenKey = "";
    const fakeLimiter = {
      limit: async ({ key }: { key: string }) => {
        seenKey = key;
        return { success: false };
      },
    } as unknown as RateLimit;

    const limited = await req(
      "/gis",
      {
        headers: {
          "CF-Connecting-IP": "203.0.113.42",
          "X-Forwarded-For": "1.2.3.4",
        },
      },
      { REDIRECT_LIMITER: fakeLimiter },
    );
    expect(limited.status).toBe(429);
    expect(limited.headers.get("Retry-After")).toBe("60");
    expect(seenKey).toBe("redirect:203.0.113.42");
  });
});
