import { Hono } from "hono";
import { validateUrl } from "../services/validator";
import { saveUrl } from "../services/shortener";
import { logger } from "../utils/logger";

export const shortenRoute = new Hono();

shortenRoute.post("/api/shorten", async (c) => {
  const body = await c.req.json();
  const { url, customSlug } = body;

  if (!url) {
    return c.json({ error: "URL is required" }, 400);
  }

  // Validate URL
  const validation = validateUrl(url);
  if (!validation.valid) {
    return c.json({ error: validation.error }, 400);
  }

  // Validate custom slug if provided
  if (customSlug) {
    if (!/^[a-zA-Z0-9]{3,20}$/.test(customSlug)) {
      return c.json(
        { error: "Custom slug must be 3-20 alphanumeric characters" },
        400
      );
    }
  }

  // Save URL
  try {
    const code = await saveUrl(url, customSlug);

    logger.create(code, url);

    const shortUrl = `https://${c.req.header("host") || "tegarwk.dev"}/${code}`;

    return c.json(
      {
        shortCode: code,
        shortUrl,
        destination: url,
      },
      201
    );
  } catch (error) {
    if (error instanceof Error && error.message.includes("already exists")) {
      return c.json({ error: error.message }, 409);
    }

    logger.error(`Failed to create short link: ${error}`);
    return c.json({ error: "Failed to create short link" }, 500);
  }
});
