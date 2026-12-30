import { createRoute, type OpenAPIHono, z } from "@hono/zod-openapi";
import { apiKeyAuth } from "../middleware/auth";
import { createRateLimitMiddleware } from "../middleware/rateLimit";
import { buildEvilUrl } from "../services/evilParams";
import {
  createLink,
  deleteLink,
  getLink,
  getLinkStats,
  listDemoLinks,
  listLinks,
  SlugConflictError,
  updateLink,
} from "../services/linksRepo";
import { validateSlug, validateUrl } from "../services/validator";
import type { AppEnv } from "../types/env";

const LinkSchema = z.object({
  code: z.string(),
  mode: z.enum(["short", "evil"]),
  destination: z.string().url(),
  redirectMode: z.enum(["interstitial", "direct"]),
  expiresAt: z.string().nullable(),
  disabled: z.boolean(),
  isDemo: z.boolean(),
  clicks: z.number().int().nonnegative(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const ErrorSchema = z.object({
  error: z.string(),
});

const CreateLinkBodySchema = z.object({
  url: z.string().min(1).max(2048),
  mode: z.enum(["short", "evil"]).default("short"),
  customSlug: z.string().min(3).max(32).optional(),
  redirectMode: z.enum(["interstitial", "direct"]).optional(),
  expiresInSec: z
    .number()
    .int()
    .min(60)
    .max(365 * 24 * 3600)
    .optional(),
});

const UpdateLinkBodySchema = z.object({
  disabled: z.boolean().optional(),
  redirectMode: z.enum(["interstitial", "direct"]).optional(),
  expiresAt: z.string().datetime().nullable().optional(),
});

const ValidateBodySchema = z.object({
  url: z.string().min(1).max(2048),
});

export function registerApiRoutes(app: OpenAPIHono<AppEnv>): void {
  const publicLimit = createRateLimitMiddleware("PUBLIC_API_LIMITER", "public_api");

  // 1. Health check
  const healthRoute = createRoute({
    method: "get",
    path: "/health",
    tags: ["System"],
    summary: "Worker and D1 health check",
    responses: {
      200: {
        description: "Healthy",
        content: {
          "application/json": {
            schema: z.object({ status: z.literal("ok"), db: z.literal("connected") }),
          },
        },
      },
      503: {
        description: "Database unavailable",
        content: { "application/json": { schema: ErrorSchema } },
      },
    },
  });

  app.openapi(healthRoute, async (c) => {
    try {
      await c.env.DB.prepare("SELECT 1").first();
      return c.json({ status: "ok" as const, db: "connected" as const }, 200);
    } catch {
      return c.json({ error: "D1 database unreachable." }, 503);
    }
  });

  // 2. Public curated demo links
  app.use("/api/demo", publicLimit);
  const demoRoute = createRoute({
    method: "get",
    path: "/api/demo",
    tags: ["Public"],
    summary: "List curated read-only demo links and live click counts",
    responses: {
      200: {
        description: "Demo links",
        content: {
          "application/json": {
            schema: z.object({ items: z.array(LinkSchema) }),
          },
        },
      },
    },
  });

  app.openapi(demoRoute, async (c) => {
    const items = await listDemoLinks(c.env.DB);
    return c.json({ items }, 200);
  });

  // 3. Public URL validator + Evil Lengthener preview (zero DB writes)
  app.use("/api/validate", publicLimit);
  const validateRoute = createRoute({
    method: "post",
    path: "/api/validate",
    tags: ["Public"],
    summary: "Validate a URL against SSRF/abuse rules and preview an evil lengthened URL",
    request: {
      body: {
        content: { "application/json": { schema: ValidateBodySchema } },
        required: true,
      },
    },
    responses: {
      200: {
        description: "Valid URL",
        content: {
          "application/json": {
            schema: z.object({
              valid: z.literal(true),
              normalizedUrl: z.string(),
              warnings: z.array(z.string()),
              evilPreviewUrl: z.string(),
            }),
          },
        },
      },
      400: {
        description: "Blocked or invalid URL",
        content: { "application/json": { schema: ErrorSchema } },
      },
    },
  });

  app.openapi(validateRoute, async (c) => {
    const { url } = c.req.valid("json");
    const publicHost = c.env.PUBLIC_HOST || "s.tegarwk.dev";
    const result = validateUrl(url, publicHost);
    if (!result.valid || !result.normalizedUrl) {
      return c.json({ error: result.error ?? "Invalid URL." }, 400);
    }

    const origin = `https://${publicHost}`;
    return c.json(
      {
        valid: true as const,
        normalizedUrl: result.normalizedUrl,
        warnings: result.warnings,
        evilPreviewUrl: buildEvilUrl(origin, "preview", 20),
      },
      200,
    );
  });

  // Owner-protected endpoints (/api/links and /api/links/*)
  app.use("/api/links", apiKeyAuth);
  app.use("/api/links/*", apiKeyAuth);

  // 4. Create link
  const createLinkRoute = createRoute({
    method: "post",
    path: "/api/links",
    tags: ["Links (Owner)"],
    summary: "Create a short or evil link",
    security: [{ ApiKeyAuth: [] }],
    request: {
      body: {
        content: { "application/json": { schema: CreateLinkBodySchema } },
        required: true,
      },
    },
    responses: {
      201: {
        description: "Link created",
        content: {
          "application/json": {
            schema: z.object({
              link: LinkSchema,
              shortUrl: z.string().optional(),
              evilUrl: z.string().optional(),
              warnings: z.array(z.string()),
            }),
          },
        },
      },
      400: {
        description: "Validation error",
        content: { "application/json": { schema: ErrorSchema } },
      },
      401: {
        description: "Unauthorized",
        content: { "application/json": { schema: ErrorSchema } },
      },
      409: {
        description: "Slug conflict",
        content: { "application/json": { schema: ErrorSchema } },
      },
    },
  });

  app.openapi(createLinkRoute, async (c) => {
    const body = c.req.valid("json");
    const publicHost = c.env.PUBLIC_HOST || "s.tegarwk.dev";
    const check = validateUrl(body.url, publicHost);
    if (!check.valid || !check.normalizedUrl) {
      return c.json({ error: check.error ?? "Invalid URL." }, 400);
    }

    if (body.customSlug) {
      const slugCheck = validateSlug(body.customSlug);
      if (!slugCheck.valid) {
        return c.json({ error: slugCheck.error ?? "Invalid slug." }, 400);
      }
    }

    try {
      const link = await createLink(c.env.DB, {
        destination: check.normalizedUrl,
        mode: body.mode,
        customSlug: body.customSlug,
        redirectMode: body.redirectMode,
        expiresInSec: body.expiresInSec,
      });

      const origin = `https://${publicHost}`;
      const payload =
        link.mode === "evil"
          ? {
              link,
              evilUrl: buildEvilUrl(origin, link.code),
              warnings: check.warnings,
            }
          : {
              link,
              shortUrl: `${origin}/${link.code}`,
              warnings: check.warnings,
            };

      console.info(JSON.stringify({ event: "link_created", code: link.code, mode: link.mode }));
      return c.json(payload, 201);
    } catch (err) {
      if (err instanceof SlugConflictError) {
        return c.json({ error: err.message }, 409);
      }
      throw err;
    }
  });

  // 5. List links
  const listLinksRoute = createRoute({
    method: "get",
    path: "/api/links",
    tags: ["Links (Owner)"],
    summary: "List links with pagination and optional mode filter",
    security: [{ ApiKeyAuth: [] }],
    request: {
      query: z.object({
        limit: z.coerce.number().int().min(1).max(100).default(20),
        offset: z.coerce.number().int().min(0).default(0),
        mode: z.enum(["short", "evil"]).optional(),
      }),
    },
    responses: {
      200: {
        description: "Paginated links",
        content: {
          "application/json": {
            schema: z.object({
              items: z.array(LinkSchema),
              total: z.number().int().nonnegative(),
              limit: z.number().int(),
              offset: z.number().int(),
            }),
          },
        },
      },
      401: {
        description: "Unauthorized",
        content: { "application/json": { schema: ErrorSchema } },
      },
    },
  });

  app.openapi(listLinksRoute, async (c) => {
    const { limit, offset, mode } = c.req.valid("query");
    const result = await listLinks(c.env.DB, { limit, offset, mode });
    return c.json({ ...result, limit, offset }, 200);
  });

  // 6. Get single link
  const getLinkRoute = createRoute({
    method: "get",
    path: "/api/links/{code}",
    tags: ["Links (Owner)"],
    summary: "Get metadata for a link",
    security: [{ ApiKeyAuth: [] }],
    request: {
      params: z.object({ code: z.string().min(1) }),
    },
    responses: {
      200: { description: "Link found", content: { "application/json": { schema: LinkSchema } } },
      401: {
        description: "Unauthorized",
        content: { "application/json": { schema: ErrorSchema } },
      },
      404: { description: "Not found", content: { "application/json": { schema: ErrorSchema } } },
    },
  });

  app.openapi(getLinkRoute, async (c) => {
    const { code } = c.req.valid("param");
    const link = await getLink(c.env.DB, code);
    if (!link) return c.json({ error: "Link not found." }, 404);
    return c.json(link, 200);
  });

  // 7. Update link
  const updateLinkRoute = createRoute({
    method: "patch",
    path: "/api/links/{code}",
    tags: ["Links (Owner)"],
    summary: "Toggle disabled state, redirect mode, or expiry",
    security: [{ ApiKeyAuth: [] }],
    request: {
      params: z.object({ code: z.string().min(1) }),
      body: {
        content: { "application/json": { schema: UpdateLinkBodySchema } },
        required: true,
      },
    },
    responses: {
      200: { description: "Updated link", content: { "application/json": { schema: LinkSchema } } },
      401: {
        description: "Unauthorized",
        content: { "application/json": { schema: ErrorSchema } },
      },
      404: { description: "Not found", content: { "application/json": { schema: ErrorSchema } } },
    },
  });

  app.openapi(updateLinkRoute, async (c) => {
    const { code } = c.req.valid("param");
    const body = c.req.valid("json");
    const updated = await updateLink(c.env.DB, code, body);
    if (!updated) return c.json({ error: "Link not found." }, 404);
    return c.json(updated, 200);
  });

  // 8. Delete link
  const deleteLinkRoute = createRoute({
    method: "delete",
    path: "/api/links/{code}",
    tags: ["Links (Owner)"],
    summary: "Delete a link and cascade its click events",
    security: [{ ApiKeyAuth: [] }],
    request: {
      params: z.object({ code: z.string().min(1) }),
    },
    responses: {
      200: {
        description: "Deleted",
        content: {
          "application/json": { schema: z.object({ deleted: z.literal(true), code: z.string() }) },
        },
      },
      401: {
        description: "Unauthorized",
        content: { "application/json": { schema: ErrorSchema } },
      },
      404: { description: "Not found", content: { "application/json": { schema: ErrorSchema } } },
    },
  });

  app.openapi(deleteLinkRoute, async (c) => {
    const { code } = c.req.valid("param");
    const removed = await deleteLink(c.env.DB, code);
    if (!removed) return c.json({ error: "Link not found." }, 404);
    return c.json({ deleted: true as const, code }, 200);
  });

  // 9. Link analytics stats
  const statsRoute = createRoute({
    method: "get",
    path: "/api/links/{code}/stats",
    tags: ["Links (Owner)"],
    summary: "Get privacy-safe click analytics for a link",
    security: [{ ApiKeyAuth: [] }],
    request: {
      params: z.object({ code: z.string().min(1) }),
    },
    responses: {
      200: {
        description: "Link statistics",
        content: {
          "application/json": {
            schema: z.object({
              link: LinkSchema,
              topCountries: z.array(z.object({ country: z.string(), count: z.number().int() })),
              topReferers: z.array(z.object({ refererHost: z.string(), count: z.number().int() })),
              deviceBreakdown: z.array(
                z.object({
                  deviceClass: z.enum(["desktop", "mobile", "bot", "other"]),
                  count: z.number().int(),
                }),
              ),
              dailyClicks: z.array(z.object({ day: z.string(), count: z.number().int() })),
            }),
          },
        },
      },
      401: {
        description: "Unauthorized",
        content: { "application/json": { schema: ErrorSchema } },
      },
      404: { description: "Not found", content: { "application/json": { schema: ErrorSchema } } },
    },
  });

  app.openapi(statsRoute, async (c) => {
    const { code } = c.req.valid("param");
    const stats = await getLinkStats(c.env.DB, code);
    if (!stats) return c.json({ error: "Link not found." }, 404);
    return c.json(stats, 200);
  });
}
