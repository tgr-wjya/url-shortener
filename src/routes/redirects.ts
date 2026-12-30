import type { OpenAPIHono } from "@hono/zod-openapi";
import type { Context } from "hono";
import { createRateLimitMiddleware } from "../middleware/rateLimit";
import { getLinkForRoute, isLinkExpired, type LinkMode, recordClick } from "../services/linksRepo";
import { validateUrl } from "../services/validator";
import type { AppEnv } from "../types/env";
import { renderInterstitialPage, renderNotFoundPage } from "../views/interstitial";

async function handleRedirect(c: Context<AppEnv>, mode: LinkMode): Promise<Response> {
  const code = c.req.param("code") ?? "";
  const link = await getLinkForRoute(c.env.DB, code, mode);

  if (!link) {
    return c.html(renderNotFoundPage(code, "not found"), 404);
  }
  if (link.disabled) {
    return c.html(renderNotFoundPage(code, "disabled by owner"), 410);
  }
  if (isLinkExpired(link)) {
    return c.html(renderNotFoundPage(code, "expired"), 410);
  }

  const publicHost = c.env.PUBLIC_HOST || "s.tegarwk.dev";
  const check = validateUrl(link.destination, publicHost);
  if (!check.valid || !check.normalizedUrl) {
    return c.html(renderInterstitialPage(link, publicHost), 400);
  }

  const cf = (c.req.raw as Request & { cf?: { country?: string } }).cf;
  const clickPromise = recordClick(c.env.DB, {
    code: link.code,
    country: cf?.country,
    referer: c.req.header("Referer"),
    userAgent: c.req.header("User-Agent"),
  }).catch((err: unknown) => {
    console.error(
      JSON.stringify({ event: "click_record_error", code: link.code, err: String(err) }),
    );
  });

  // Never destructure executionCtx.waitUntil — call directly on receiver
  try {
    c.executionCtx.waitUntil(clickPromise);
  } catch {
    // Fallback when executed outside Workers ExecutionContext
    await clickPromise;
  }

  if (mode === "short" && link.redirectMode === "direct") {
    return c.redirect(check.normalizedUrl, 302);
  }

  // Strict zero-script CSP on interstitial pages
  c.header(
    "Content-Security-Policy",
    "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'",
  );
  return c.html(renderInterstitialPage(link, publicHost), 200);
}

export function registerRedirectRoutes(app: OpenAPIHono<AppEnv>): void {
  const redirectLimit = createRateLimitMiddleware("REDIRECT_LIMITER", "redirect");

  app.get("/evil/:code", redirectLimit, (c) => handleRedirect(c, "evil"));
  app.get("/:code", redirectLimit, (c) => handleRedirect(c, "short"));
}
