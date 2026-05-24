# Evil URL Lengthener Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add satirical `/evil/*` routes that make URLs comically long and sketchy with 50-100 random tracking params, while maintaining the professional verification page for comedic contrast.

**Architecture:** Reuse existing infrastructure (Redis, middleware, confirmation page). New routes under `/evil/*` namespace with separate key prefix (`evil:shortcode:{code}`). Fresh param generation on each request for maximum variety.

**Tech Stack:** Bun, Hono, Redis, TypeScript

---

## File Structure

**New files to create:**
- `src/services/paramGenerator.ts` — Generate random tracking params (corporate/sketchy/gibberish)
- `src/services/evilLengthener.ts` — Core lengthening logic with Redis storage
- `src/routes/evil/lengthen.ts` — POST /evil/make-sketchy endpoint
- `src/routes/evil/redirect.ts` — GET /evil/:code endpoint
- `src/routes/evil/stats.ts` — GET /evil/trust-me-bro/:code endpoint
- `tests/services/paramGenerator.test.ts` — Test param generation
- `tests/services/evilLengthener.test.ts` — Test lengthening service
- `tests/routes/evil/lengthen.test.ts` — Test lengthen endpoint
- `tests/routes/evil/redirect.test.ts` — Test redirect endpoint
- `tests/routes/evil/stats.test.ts` — Test stats endpoint

**Files to modify:**
- `src/index.ts` — Register evil routes

**Files to reuse (no modifications):**
- `src/services/redis.ts` — Redis connection
- `src/services/validator.ts` — URL validation
- `src/middleware/auth.ts` — API key auth
- `src/middleware/rateLimit.ts` — Rate limiting
- `src/views/confirmation.ts` — Confirmation page template
- `src/utils/logger.ts` — Logging

---

## Task 1: Param Generator Service

**Files:**
- Create: `src/services/paramGenerator.ts`
- Test: `tests/services/paramGenerator.test.ts`

- [ ] **Step 1: Write failing test for corporate params**

Create `tests/services/paramGenerator.test.ts`:

```typescript
import { describe, expect, test } from "bun:test";
import { generateCorporateParam, generateSketchyParam, generateGibberishParam, generateTrackingParams } from "../../src/services/paramGenerator";

describe("Corporate Param Generator", () => {
  test("generates corporate tracking param", () => {
    const param = generateCorporateParam();
    
    expect(param.key).toBeTruthy();
    expect(param.value).toBeTruthy();
    expect(typeof param.key).toBe("string");
    expect(typeof param.value).toBe("string");
  });

  test("uses valid corporate tracking keys", () => {
    const validKeys = [
      "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term",
      "fbclid", "gclid", "msclkid", "mc_eid"
    ];
    
    const param = generateCorporateParam();
    expect(validKeys).toContain(param.key);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test tests/services/paramGenerator.test.ts`
Expected: FAIL with "Cannot find module"

- [ ] **Step 3: Write minimal implementation for corporate params**

Create `src/services/paramGenerator.ts`:

```typescript
export interface TrackingParam {
  key: string;
  value: string;
}

const CORPORATE_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "fbclid",
  "gclid",
  "msclkid",
  "mc_eid",
];

const CORPORATE_VALUES = [
  "dark_web",
  "suspicious",
  "definitely_legit",
  "trust_me",
  "not_a_scam",
  "certified_safe",
];

function randomChoice<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

function randomAlphanumeric(length: number): string {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

export function generateCorporateParam(): TrackingParam {
  const key = randomChoice(CORPORATE_KEYS);
  const useRandom = Math.random() > 0.5;
  const value = useRandom ? randomAlphanumeric(16) : randomChoice(CORPORATE_VALUES);
  
  return { key, value };
}

export function generateSketchyParam(): TrackingParam {
  return { key: "", value: "" };
}

export function generateGibberishParam(): TrackingParam {
  return { key: "", value: "" };
}

export function generateTrackingParams(count: number): TrackingParam[] {
  return [];
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test tests/services/paramGenerator.test.ts`
Expected: PASS

- [ ] **Step 5: Write failing test for sketchy params**

Add to `tests/services/paramGenerator.test.ts`:

```typescript
describe("Sketchy Param Generator", () => {
  test("generates sketchy param", () => {
    const param = generateSketchyParam();
    
    expect(param.key).toBeTruthy();
    expect(param.value).toBeTruthy();
  });

  test("uses valid sketchy keys", () => {
    const validKeys = [
      "free_money", "no_virus", "click_here", "limited_time", "act_now",
      "download_now", "claim_prize", "urgent_action", "verify_account"
    ];
    
    const param = generateSketchyParam();
    expect(validKeys).toContain(param.key);
  });

  test("uses valid sketchy values", () => {
    const validValues = ["true", "confirmed", "YES", "NOW", "URGENT"];
    
    const param = generateSketchyParam();
    expect(validValues).toContain(param.value);
  });
});
```

- [ ] **Step 6: Run test to verify it fails**

Run: `bun test tests/services/paramGenerator.test.ts`
Expected: FAIL with empty key/value assertion errors

- [ ] **Step 7: Implement sketchy param generation**

Update `src/services/paramGenerator.ts`:

```typescript
const SKETCHY_KEYS = [
  "free_money",
  "no_virus",
  "click_here",
  "limited_time",
  "act_now",
  "download_now",
  "claim_prize",
  "urgent_action",
  "verify_account",
];

const SKETCHY_VALUES = ["true", "confirmed", "YES", "NOW", "URGENT"];

export function generateSketchyParam(): TrackingParam {
  const key = randomChoice(SKETCHY_KEYS);
  const value = randomChoice(SKETCHY_VALUES);
  
  return { key, value };
}
```

- [ ] **Step 8: Run test to verify it passes**

Run: `bun test tests/services/paramGenerator.test.ts`
Expected: PASS

- [ ] **Step 9: Write failing test for gibberish params**

Add to `tests/services/paramGenerator.test.ts`:

```typescript
describe("Gibberish Param Generator", () => {
  test("generates gibberish param", () => {
    const param = generateGibberishParam();
    
    expect(param.key).toHaveLength(4);
    expect(param.value).toHaveLength(8);
    expect(/^[a-zA-Z0-9]+$/.test(param.key)).toBe(true);
    expect(/^[a-zA-Z0-9]+$/.test(param.value)).toBe(true);
  });

  test("generates different gibberish on multiple calls", () => {
    const params = new Set();
    for (let i = 0; i < 20; i++) {
      const param = generateGibberishParam();
      params.add(`${param.key}=${param.value}`);
    }
    // Should have high uniqueness
    expect(params.size).toBeGreaterThan(15);
  });
});
```

- [ ] **Step 10: Run test to verify it fails**

Run: `bun test tests/services/paramGenerator.test.ts`
Expected: FAIL with length assertion errors

- [ ] **Step 11: Implement gibberish param generation**

Update `src/services/paramGenerator.ts`:

```typescript
export function generateGibberishParam(): TrackingParam {
  const key = randomAlphanumeric(4);
  const value = randomAlphanumeric(8);
  
  return { key, value };
}
```

- [ ] **Step 12: Run test to verify it passes**

Run: `bun test tests/services/paramGenerator.test.ts`
Expected: PASS

- [ ] **Step 13: Write failing test for main tracking params generator**

Add to `tests/services/paramGenerator.test.ts`:

```typescript
describe("Tracking Params Generator", () => {
  test("generates requested number of params", () => {
    const params = generateTrackingParams(60);
    expect(params).toHaveLength(60);
  });

  test("generates params between 50-100 for default call", () => {
    const params = generateTrackingParams();
    expect(params.length).toBeGreaterThanOrEqual(50);
    expect(params.length).toBeLessThanOrEqual(100);
  });

  test("mixes all three param types", () => {
    const params = generateTrackingParams(90);
    
    const corporateKeys = [
      "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term",
      "fbclid", "gclid", "msclkid", "mc_eid"
    ];
    const sketchyKeys = [
      "free_money", "no_virus", "click_here", "limited_time", "act_now",
      "download_now", "claim_prize", "urgent_action", "verify_account"
    ];
    
    const hasCorporate = params.some(p => corporateKeys.includes(p.key));
    const hasSketchy = params.some(p => sketchyKeys.includes(p.key));
    const hasGibberish = params.some(p => !corporateKeys.includes(p.key) && !sketchyKeys.includes(p.key));
    
    expect(hasCorporate).toBe(true);
    expect(hasSketchy).toBe(true);
    expect(hasGibberish).toBe(true);
  });

  test("URL encodes params correctly", () => {
    const params = generateTrackingParams(10);
    const queryString = params.map(p => `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`).join("&");
    
    expect(queryString).toBeTruthy();
    expect(queryString).toContain("=");
    expect(queryString).toContain("&");
  });
});
```

- [ ] **Step 14: Run test to verify it fails**

Run: `bun test tests/services/paramGenerator.test.ts`
Expected: FAIL with "expected [] to have length 60"

- [ ] **Step 15: Implement main tracking params generator**

Update `src/services/paramGenerator.ts`:

```typescript
export function generateTrackingParams(count?: number): TrackingParam[] {
  const targetCount = count ?? Math.floor(Math.random() * 51) + 50; // 50-100
  const params: TrackingParam[] = [];
  
  const generators = [
    generateCorporateParam,
    generateSketchyParam,
    generateGibberishParam,
  ];
  
  for (let i = 0; i < targetCount; i++) {
    const generator = randomChoice(generators);
    params.push(generator());
  }
  
  // Shuffle for randomness
  for (let i = params.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [params[i], params[j]] = [params[j], params[i]];
  }
  
  return params;
}
```

- [ ] **Step 16: Run test to verify it passes**

Run: `bun test tests/services/paramGenerator.test.ts`
Expected: PASS

- [ ] **Step 17: Commit param generator**

```bash
git add src/services/paramGenerator.ts tests/services/paramGenerator.test.ts
git commit -m "feat: add tracking param generator for evil urls

Generates 50-100 random params mixing corporate tracking, sketchy scam
vibes, and random gibberish for maximum untrustworthiness.

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 2: Evil Lengthener Service

**Files:**
- Create: `src/services/evilLengthener.ts`
- Test: `tests/services/evilLengthener.test.ts`

- [ ] **Step 1: Write failing test for code generation**

Create `tests/services/evilLengthener.test.ts`:

```typescript
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { redis } from "../../src/services/redis";
import { generateEvilCode, saveEvilUrl, getEvilUrl } from "../../src/services/evilLengthener";

describe("Evil Code Generator", () => {
  test("generates 6-character alphanumeric code", () => {
    const code = generateEvilCode();
    expect(code).toHaveLength(6);
    expect(/^[a-zA-Z0-9]+$/.test(code)).toBe(true);
  });

  test("generates unique codes on multiple calls", () => {
    const codes = new Set();
    for (let i = 0; i < 100; i++) {
      codes.add(generateEvilCode());
    }
    expect(codes.size).toBe(100);
  });
});

describe("Evil URL Storage", () => {
  beforeEach(async () => {
    await redis.flushdb();
  });

  afterEach(async () => {
    await redis.flushdb();
  });

  test("saves evil URL with generated code", async () => {
    const code = await saveEvilUrl("https://example.com");

    expect(code).toHaveLength(6);

    const stored = await redis.get(`evil:shortcode:${code}`);
    expect(stored).toBeTruthy();

    const parsed = JSON.parse(stored!);
    expect(parsed.url).toBe("https://example.com");
    expect(parsed.createdAt).toBeTruthy();
    expect(parsed.clicks).toBe(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test tests/services/evilLengthener.test.ts`
Expected: FAIL with "Cannot find module"

- [ ] **Step 3: Write minimal implementation**

Create `src/services/evilLengthener.ts`:

```typescript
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

  const exists = await redis.exists(`evil:shortcode:${code}`);
  if (exists) {
    if (customSlug) {
      throw new Error(`Custom slug '${customSlug}' already exists`);
    }

    let retries = 0;
    while (exists && retries < 3) {
      code = generateEvilCode();
      const stillExists = await redis.exists(`evil:shortcode:${code}`);
      if (!stillExists) break;
      retries++;
    }

    if (retries === 3) {
      throw new Error("Failed to generate unique short code after 3 attempts");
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

  return JSON.parse(data);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test tests/services/evilLengthener.test.ts`
Expected: PASS

- [ ] **Step 5: Write failing test for custom slug**

Add to `tests/services/evilLengthener.test.ts`:

```typescript
test("saves evil URL with custom slug", async () => {
  const code = await saveEvilUrl("https://example.com", "custom");

  expect(code).toBe("custom");

  const stored = await redis.get("evil:shortcode:custom");
  expect(stored).toBeTruthy();
});

test("rejects duplicate custom slug", async () => {
  await saveEvilUrl("https://example.com", "duplicate");

  await expect(saveEvilUrl("https://other.com", "duplicate")).rejects.toThrow("already exists");
});
```

- [ ] **Step 6: Run test to verify it passes**

Run: `bun test tests/services/evilLengthener.test.ts`
Expected: PASS (already implemented in step 3)

- [ ] **Step 7: Write failing test for retrieval**

Add to `tests/services/evilLengthener.test.ts`:

```typescript
test("retrieves stored evil URL", async () => {
  const code = await saveEvilUrl("https://example.com");

  const result = await getEvilUrl(code);

  expect(result).toBeTruthy();
  expect(result?.url).toBe("https://example.com");
  expect(result?.clicks).toBe(0);
});

test("returns null for non-existent code", async () => {
  const result = await getEvilUrl("nonexist");
  expect(result).toBeNull();
});
```

- [ ] **Step 8: Run test to verify it passes**

Run: `bun test tests/services/evilLengthener.test.ts`
Expected: PASS (already implemented in step 3)

- [ ] **Step 9: Commit evil lengthener service**

```bash
git add src/services/evilLengthener.ts tests/services/evilLengthener.test.ts
git commit -m "feat: add evil lengthener service

Code generation and Redis storage for evil URLs with evil:shortcode:
prefix to separate from normal shortener.

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 3: POST /evil/make-sketchy Endpoint

**Files:**
- Create: `src/routes/evil/lengthen.ts`
- Test: `tests/routes/evil/lengthen.test.ts`

- [ ] **Step 1: Write failing test for basic lengthening**

Create `tests/routes/evil/lengthen.test.ts`:

```typescript
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { apiKeyAuth } from "../../../src/middleware/auth";
import { lengthenRoute } from "../../../src/routes/evil/lengthen";
import { redis } from "../../../src/services/redis";

const app = new Hono();
app.use("/evil/*", apiKeyAuth);
app.route("/", lengthenRoute);

describe("POST /evil/make-sketchy", () => {
  beforeEach(async () => {
    await redis.flushdb();
  });

  afterEach(async () => {
    await redis.flushdb();
  });

  test("creates evil lengthened URL", async () => {
    const res = await app.request("/evil/make-sketchy", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": process.env.API_KEY || "test-key",
      },
      body: JSON.stringify({ url: "https://example.com" }),
    });

    expect(res.status).toBe(201);

    const json = await res.json();
    expect(json.shortCode).toHaveLength(6);
    expect(json.evilUrl).toContain("/evil/");
    expect(json.evilUrl).toContain("?");
    expect(json.destination).toBe("https://example.com");
  });

  test("requires API key", async () => {
    const res = await app.request("/evil/make-sketchy", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ url: "https://example.com" }),
    });

    expect(res.status).toBe(401);
  });

  test("requires URL", async () => {
    const res = await app.request("/evil/make-sketchy", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": process.env.API_KEY || "test-key",
      },
      body: JSON.stringify({}),
    });

    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toContain("required");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test tests/routes/evil/lengthen.test.ts`
Expected: FAIL with "Cannot find module"

- [ ] **Step 3: Create route directory**

```bash
mkdir -p src/routes/evil
```

- [ ] **Step 4: Write minimal implementation**

Create `src/routes/evil/lengthen.ts`:

```typescript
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
    const queryString = params.map(p => `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`).join("&");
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
```

- [ ] **Step 5: Run test to verify it passes**

Run: `bun test tests/routes/evil/lengthen.test.ts`
Expected: PASS

- [ ] **Step 6: Write failing test for custom slug**

Add to `tests/routes/evil/lengthen.test.ts`:

```typescript
test("creates evil URL with custom slug", async () => {
  const res = await app.request("/evil/make-sketchy", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": process.env.API_KEY || "test-key",
    },
    body: JSON.stringify({ url: "https://example.com", customSlug: "custom" }),
  });

  expect(res.status).toBe(201);

  const json = await res.json();
  expect(json.shortCode).toBe("custom");
  expect(json.evilUrl).toContain("/evil/custom");
});

test("rejects invalid URL", async () => {
  const res = await app.request("/evil/make-sketchy", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": process.env.API_KEY || "test-key",
    },
    body: JSON.stringify({ url: "http://localhost/test" }),
  });

  expect(res.status).toBe(400);
  const json = await res.json();
  expect(json.error).toBeTruthy();
});

test("generates long query string", async () => {
  const res = await app.request("/evil/make-sketchy", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": process.env.API_KEY || "test-key",
    },
    body: JSON.stringify({ url: "https://example.com" }),
  });

  expect(res.status).toBe(201);

  const json = await res.json();
  const url = new URL(json.evilUrl);
  const paramCount = url.searchParams.size;
  
  expect(paramCount).toBeGreaterThanOrEqual(50);
  expect(paramCount).toBeLessThanOrEqual(100);
});
```

- [ ] **Step 7: Run test to verify it passes**

Run: `bun test tests/routes/evil/lengthen.test.ts`
Expected: PASS (already implemented in step 4)

- [ ] **Step 8: Commit lengthen endpoint**

```bash
git add src/routes/evil/lengthen.ts tests/routes/evil/lengthen.test.ts
git commit -m "feat: add POST /evil/make-sketchy endpoint

Creates evil lengthened URLs with 50-100 random tracking params.
Supports custom slugs and validates URLs.

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 4: GET /evil/:code Redirect Endpoint

**Files:**
- Create: `src/routes/evil/redirect.ts`
- Test: `tests/routes/evil/redirect.test.ts`

- [ ] **Step 1: Write failing test for redirect**

Create `tests/routes/evil/redirect.test.ts`:

```typescript
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { evilRedirectRoute } from "../../../src/routes/evil/redirect";
import { redis } from "../../../src/services/redis";
import { saveEvilUrl } from "../../../src/services/evilLengthener";

const app = new Hono();
app.route("/", evilRedirectRoute);

describe("GET /evil/:code", () => {
  beforeEach(async () => {
    await redis.flushdb();
  });

  afterEach(async () => {
    await redis.flushdb();
  });

  test("returns confirmation page for valid code", async () => {
    const code = await saveEvilUrl("https://example.com");

    const res = await app.request(`/evil/${code}`);

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");

    const html = await res.text();
    expect(html).toContain("https://example.com");
    expect(html).toContain("tegarwk.dev");
  });

  test("returns 404 for non-existent code", async () => {
    const res = await app.request("/evil/nonexist");

    expect(res.status).toBe(404);
    const json = await res.json();
    expect(json.error).toContain("not found");
  });

  test("increments click counter", async () => {
    const code = await saveEvilUrl("https://example.com");

    await app.request(`/evil/${code}`);

    const clicks = await redis.get(`evil:clicks:${code}`);
    expect(clicks).toBe("1");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test tests/routes/evil/redirect.test.ts`
Expected: FAIL with "Cannot find module"

- [ ] **Step 3: Write minimal implementation**

Create `src/routes/evil/redirect.ts`:

```typescript
import { Hono } from "hono";
import { redis } from "../../services/redis";
import { getEvilUrl } from "../../services/evilLengthener";
import { logger } from "../../utils/logger";
import { generateConfirmationPage } from "../../views/confirmation";

export const evilRedirectRoute = new Hono();

evilRedirectRoute.get("/evil/:code", async (c) => {
  const code = c.req.param("code");

  const urlData = await getEvilUrl(code);

  if (!urlData) {
    return c.json({ error: "Evil link not found" }, 404);
  }

  await redis.incr(`evil:clicks:${code}`);

  const ip = c.req.header("X-Forwarded-For") || c.req.header("X-Real-IP") || "unknown";
  const userAgent = c.req.header("User-Agent") || "unknown";
  logger.access(code, ip, userAgent);

  const confirmationHtml = generateConfirmationPage(urlData.url);
  return c.html(confirmationHtml);
});
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test tests/routes/evil/redirect.test.ts`
Expected: PASS

- [ ] **Step 5: Write failing test for logging**

Add to `tests/routes/evil/redirect.test.ts`:

```typescript
test("reuses confirmation page template", async () => {
  const code = await saveEvilUrl("https://example.com");

  const res = await app.request(`/evil/${code}`);

  const html = await res.text();
  expect(html).toContain("🔗 tegarwk.dev");
  expect(html).toContain("Redirecting in");
  expect(html).toContain("Official Short Link");
});

test("handles query params in request", async () => {
  const code = await saveEvilUrl("https://example.com");

  const res = await app.request(`/evil/${code}?utm_source=test&fbclid=123`);

  expect(res.status).toBe(200);
});
```

- [ ] **Step 6: Run test to verify it passes**

Run: `bun test tests/routes/evil/redirect.test.ts`
Expected: PASS (already implemented in step 3)

- [ ] **Step 7: Commit redirect endpoint**

```bash
git add src/routes/evil/redirect.ts tests/routes/evil/redirect.test.ts
git commit -m "feat: add GET /evil/:code redirect endpoint

Shows professional confirmation page (reused from original) and
increments click counter. Contrast between sketchy URL and clean page.

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 5: GET /evil/trust-me-bro/:code Stats Endpoint

**Files:**
- Create: `src/routes/evil/stats.ts`
- Test: `tests/routes/evil/stats.test.ts`

- [ ] **Step 1: Write failing test for stats retrieval**

Create `tests/routes/evil/stats.test.ts`:

```typescript
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { apiKeyAuth } from "../../../src/middleware/auth";
import { evilStatsRoute } from "../../../src/routes/evil/stats";
import { redis } from "../../../src/services/redis";
import { saveEvilUrl } from "../../../src/services/evilLengthener";

const app = new Hono();
app.use("/evil/*", apiKeyAuth);
app.route("/", evilStatsRoute);

describe("GET /evil/trust-me-bro/:code", () => {
  beforeEach(async () => {
    await redis.flushdb();
  });

  afterEach(async () => {
    await redis.flushdb();
  });

  test("returns stats for valid code", async () => {
    const code = await saveEvilUrl("https://example.com");

    const res = await app.request(`/evil/trust-me-bro/${code}`, {
      headers: {
        "X-API-Key": process.env.API_KEY || "test-key",
      },
    });

    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.shortCode).toBe(code);
    expect(json.evilUrl).toContain(`/evil/${code}`);
    expect(json.destination).toBe("https://example.com");
    expect(json.clicks).toBe(0);
    expect(json.createdAt).toBeTruthy();
  });

  test("requires API key", async () => {
    const code = await saveEvilUrl("https://example.com");

    const res = await app.request(`/evil/trust-me-bro/${code}`);

    expect(res.status).toBe(401);
  });

  test("returns 404 for non-existent code", async () => {
    const res = await app.request("/evil/trust-me-bro/nonexist", {
      headers: {
        "X-API-Key": process.env.API_KEY || "test-key",
      },
    });

    expect(res.status).toBe(404);
    const json = await res.json();
    expect(json.error).toContain("not found");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test tests/routes/evil/stats.test.ts`
Expected: FAIL with "Cannot find module"

- [ ] **Step 3: Write minimal implementation**

Create `src/routes/evil/stats.ts`:

```typescript
import { Hono } from "hono";
import { redis } from "../../services/redis";
import { getEvilUrl } from "../../services/evilLengthener";

export const evilStatsRoute = new Hono();

evilStatsRoute.get("/evil/trust-me-bro/:code", async (c) => {
  const code = c.req.param("code");

  const urlData = await getEvilUrl(code);

  if (!urlData) {
    return c.json({ error: "Evil link not found" }, 404);
  }

  const clicksStr = await redis.get(`evil:clicks:${code}`);
  const clicks = clicksStr ? Number.parseInt(clicksStr, 10) : 0;

  const host = c.req.header("host") || "tegarwk.dev";
  const evilUrl = `https://${host}/evil/${code}`;

  return c.json({
    shortCode: code,
    evilUrl,
    destination: urlData.url,
    clicks,
    createdAt: urlData.createdAt,
  });
});
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test tests/routes/evil/stats.test.ts`
Expected: PASS

- [ ] **Step 5: Write failing test for click counting**

Add to `tests/routes/evil/stats.test.ts`:

```typescript
test("reflects incremented clicks", async () => {
  const code = await saveEvilUrl("https://example.com");

  await redis.incr(`evil:clicks:${code}`);
  await redis.incr(`evil:clicks:${code}`);
  await redis.incr(`evil:clicks:${code}`);

  const res = await app.request(`/evil/trust-me-bro/${code}`, {
    headers: {
      "X-API-Key": process.env.API_KEY || "test-key",
    },
  });

  expect(res.status).toBe(200);

  const json = await res.json();
  expect(json.clicks).toBe(3);
});

test("returns base evil URL without params", async () => {
  const code = await saveEvilUrl("https://example.com");

  const res = await app.request(`/evil/trust-me-bro/${code}`, {
    headers: {
      "X-API-Key": process.env.API_KEY || "test-key",
    },
  });

  const json = await res.json();
  expect(json.evilUrl).not.toContain("?");
  expect(json.evilUrl).not.toContain("utm_");
});
```

- [ ] **Step 6: Run test to verify it passes**

Run: `bun test tests/routes/evil/stats.test.ts`
Expected: PASS (already implemented in step 3)

- [ ] **Step 7: Commit stats endpoint**

```bash
git add src/routes/evil/stats.ts tests/routes/evil/stats.test.ts
git commit -m "feat: add GET /evil/trust-me-bro/:code stats endpoint

Returns evil link stats with click count and destination. Shows base
URL without params since params are ephemeral.

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 6: Register Evil Routes in Main App

**Files:**
- Modify: `src/index.ts`

- [ ] **Step 1: Add evil route imports**

Add to top of `src/index.ts` after existing route imports:

```typescript
import { lengthenRoute } from "./routes/evil/lengthen";
import { evilRedirectRoute } from "./routes/evil/redirect";
import { evilStatsRoute } from "./routes/evil/stats";
```

- [ ] **Step 2: Register evil API routes (with auth)**

Add after existing API routes registration in `src/index.ts`:

```typescript
// Evil API routes (auth required, no rate limit)
app.route("/", lengthenRoute);
app.route("/", evilStatsRoute);
```

- [ ] **Step 3: Register evil redirect route (with rate limit)**

Add after existing redirect route registration in `src/index.ts`:

```typescript
// Evil redirect routes (no auth, rate limit enabled)
app.use("/evil/:code", rateLimit);
app.route("/", evilRedirectRoute);
```

- [ ] **Step 4: Start dev server and test manually**

Run: `bun --hot src/index.ts`

Test with curl:
```bash
curl -X POST http://localhost:3000/evil/make-sketchy \
  -H "Content-Type: application/json" \
  -H "X-API-Key: ${API_KEY}" \
  -d '{"url":"https://example.com"}'
```

Expected: 201 with evil URL containing params

- [ ] **Step 5: Test redirect in browser**

Visit the evil URL from previous step in browser.
Expected: Professional confirmation page, 3-second redirect

- [ ] **Step 6: Test stats endpoint**

```bash
curl http://localhost:3000/evil/trust-me-bro/{code} \
  -H "X-API-Key: ${API_KEY}"
```

Expected: 200 with stats including clicks

- [ ] **Step 7: Stop dev server**

Press Ctrl+C to stop server

- [ ] **Step 8: Run full test suite**

Run: `bun test`
Expected: All tests pass

- [ ] **Step 9: Commit route registration**

```bash
git add src/index.ts
git commit -m "feat: register evil routes in main app

Wire up /evil/make-sketchy, /evil/:code, and /evil/trust-me-bro/:code
endpoints with auth and rate limiting.

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 7: Update README Documentation

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Add evil feature to Features section**

Add after existing features list in README.md:

```markdown
- 😈 **Evil Mode**: Satirical URL lengthener that makes URLs comically sketchy
```

- [ ] **Step 2: Add evil endpoints section**

Add new section after existing API Endpoints section:

```markdown
## Evil Endpoints (Satirical)

### POST /evil/make-sketchy
Create lengthened URL with 50-100 sketchy tracking params (requires API key)

**Request:**
```json
{
  "url": "https://example.com",
  "customSlug": "optional"
}
```

**Response (201):**
```json
{
  "shortCode": "a7Kx9p",
  "evilUrl": "https://tegarwk.dev/evil/a7Kx9p?utm_source=dark_web&free_money=true&xK9m=pL4nR8tY...",
  "destination": "https://example.com"
}
```

### GET /evil/:code
Redirect via confirmation page (public, rate limited)

Shows professional verification page despite sketchy URL. Comedy through contrast.

### GET /evil/trust-me-bro/:code
View evil link statistics (requires API key)

**Response (200):**
```json
{
  "shortCode": "a7Kx9p",
  "evilUrl": "https://tegarwk.dev/evil/a7Kx9p",
  "destination": "https://example.com",
  "clicks": 42,
  "createdAt": "2026-05-25T10:30:00Z"
}
```
```

- [ ] **Step 3: Run tests to verify nothing broke**

Run: `bun test`
Expected: All tests pass

- [ ] **Step 4: Commit README update**

```bash
git add README.md
git commit -m "docs: add evil endpoints to README

Document /evil/make-sketchy, /evil/:code, and /evil/trust-me-bro/:code
endpoints with examples.

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Self-Review Checklist

**Spec coverage:**
- ✅ Param generation (corporate/sketchy/gibberish, 50-100 count) — Task 1
- ✅ Evil lengthener service (code generation, Redis storage with evil: prefix) — Task 2
- ✅ POST /evil/make-sketchy endpoint (URL validation, custom slug, auth) — Task 3
- ✅ GET /evil/:code redirect (confirmation page reuse, click counting) — Task 4
- ✅ GET /evil/trust-me-bro/:code stats (auth, returns base URL without params) — Task 5
- ✅ Route registration (auth, rate limiting) — Task 6
- ✅ Documentation — Task 7

**Placeholders:** None. All code blocks are complete.

**Type consistency:**
- `TrackingParam` interface used consistently in Task 1
- `EvilUrlData` interface used consistently in Task 2
- Return types match across tasks (code: string, params: TrackingParam[])
- Redis key prefixes consistent (`evil:shortcode:`, `evil:clicks:`)

**Dependencies:**
- Task 3 depends on Task 1 and Task 2 (imports)
- Task 4 depends on Task 2 (imports)
- Task 5 depends on Task 2 (imports)
- Task 6 depends on Tasks 3, 4, 5 (imports)
- All tasks properly ordered

---

## Execution Notes

**Total estimated time:** ~2-3 hours for complete implementation

**Testing strategy:** TDD throughout. Each task follows red-green-refactor cycle.

**Commit frequency:** After each task completes (~10-15 minutes per commit)

**Redis dependency:** Tests use `redis.flushdb()` for isolation. Ensure Redis running locally.

**Environment:** Requires `API_KEY` environment variable for auth tests. Set in `.env` file.
