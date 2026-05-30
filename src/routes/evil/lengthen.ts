import { Hono } from "hono";
import { saveEvilUrl } from "../../services/evilLengthener";
import { generateTrackingParams } from "../../services/paramGenerator";
import { validateUrl } from "../../services/validator";
import { logger } from "../../utils/logger";

export const lengthenRoute = new Hono();

lengthenRoute.post("/evil/make-sketchy", async (c) => {
  const body = await c.req.json();
  const { url, customSlug } = body;

  if (!url) {
    return c.json({ error: "URL is required" }, 400);
  }

  const validation = validateUrl(url);
  if (!validation.valid) {
    return c.json({ error: validation.error }, 400);
  }

  if (customSlug) {
    if (!/^[a-zA-Z0-9]{3,20}$/.test(customSlug)) {
      return c.json({ error: "Custom slug must be 3-20 alphanumeric characters" }, 400);
    }
  }

  try {
    const code = await saveEvilUrl(url, customSlug);

    logger.create(code, url);

    const host = c.req.header("host") || "tegarwk.dev";
    const params = generateTrackingParams();
    const queryString = params
      .map((p) => `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`)
      .join("&");
    const evilUrl = `https://${host}/evil/${code}?${queryString}`;

    return c.json(
      {
        shortCode: code,
        evilUrl,
        destination: url,
      },
      201,
    );
  } catch (error) {
    if (error instanceof Error && error.message.includes("already exists")) {
      return c.json({ error: error.message }, 409);
    }

    logger.error(`Failed to create evil link: ${error}`);
    return c.json({ error: "Failed to create evil link" }, 500);
  }
});
