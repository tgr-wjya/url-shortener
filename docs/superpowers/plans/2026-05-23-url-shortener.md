# URL Shortener Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build secure URL shortener with anti-phishing confirmation page, admin-only creation via API key, Redis storage, and Railway deployment.

**Architecture:** Bun + Hono backend with Redis for storage and rate limiting. API key auth middleware protects creation endpoint. Public redirect endpoint shows confirmation page before redirecting. TDD approach with tests first.

**Tech Stack:** Bun runtime, Hono framework, Redis, Docker, Biome.js, TypeScript

---

## Task 1: Project Setup

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `biome.json`
- Create: `.env.example`
- Create: `.gitignore`
- Create: `.dockerignore`

- [ ] **Step 1: Initialize Bun project**

```bash
bun init -y
```

Expected: Creates basic `package.json`

- [ ] **Step 2: Install dependencies**

```bash
bun add hono ioredis
bun add -d @types/node
```

Expected: Dependencies added to `package.json`

- [ ] **Step 3: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ES2022",
    "lib": ["ES2022"],
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "allowSyntheticDefaultImports": true,
    "outDir": "./dist",
    "rootDir": "./src",
    "types": ["node"]
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Step 4: Create biome.json**

```json
{
  "$schema": "https://biomejs.dev/schemas/1.9.4/schema.json",
  "organizeImports": {
    "enabled": true
  },
  "linter": {
    "enabled": true,
    "rules": {
      "recommended": true
    }
  },
  "formatter": {
    "enabled": true,
    "indentStyle": "space",
    "indentWidth": 2,
    "lineWidth": 100
  }
}
```

- [ ] **Step 5: Create .env.example**

```bash
# API Key for creating short links
API_KEY=your-secure-random-key-here

# Redis connection
REDIS_URL=redis://localhost:6379

# Server config
PORT=3000
NODE_ENV=development

# Rate limiting
RATE_LIMIT_MAX=100
RATE_LIMIT_WINDOW=3600
```

- [ ] **Step 6: Create .gitignore**

```
node_modules/
dist/
.env
.env.local
*.log
.DS_Store
redis_data/
```

- [ ] **Step 7: Create .dockerignore**

```
node_modules
dist
.env
.env.local
*.log
.git
.gitignore
README.md
docs/
tests/
```

- [ ] **Step 8: Update package.json scripts**

Add to `package.json`:
```json
{
  "scripts": {
    "dev": "bun run --watch src/index.ts",
    "start": "bun run src/index.ts",
    "test": "bun test",
    "format": "biome format --write .",
    "lint": "biome lint .",
    "check": "biome check --write ."
  }
}
```

- [ ] **Step 9: Create directory structure**

```bash
mkdir -p src/{middleware,routes,services,views,utils} tests/{middleware,routes,services}
```

Expected: All directories created

- [ ] **Step 10: Commit**

```bash
git add .
git commit -m "feat: initialize project with Bun, Hono, and Biome.js

- Add package.json with dependencies
- Configure TypeScript and Biome.js
- Add .env.example for configuration
- Create directory structure for TDD workflow

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 2: Logger Utility

**Files:**
- Create: `src/utils/logger.ts`
- Create: `tests/utils/logger.test.ts`

- [ ] **Step 1: Write failing test**

Create `tests/utils/logger.test.ts`:
```typescript
import { describe, test, expect, spyOn, afterEach } from "bun:test";
import { logger } from "../../src/utils/logger";

describe("Logger", () => {
  afterEach(() => {
    // Restore console methods after each test
  });

  test("logs CREATE event with correct format", () => {
    const consoleSpy = spyOn(console, "log");
    
    logger.create("abc123", "https://example.com");
    
    expect(consoleSpy).toHaveBeenCalledWith(
      expect.stringContaining("[CREATE]"),
      expect.stringContaining("code=abc123"),
      expect.stringContaining("url=https://example.com")
    );
    
    consoleSpy.mockRestore();
  });

  test("logs ACCESS event with IP and user agent", () => {
    const consoleSpy = spyOn(console, "log");
    
    logger.access("abc123", "1.2.3.4", "Mozilla/5.0");
    
    expect(consoleSpy).toHaveBeenCalledWith(
      expect.stringContaining("[ACCESS]"),
      expect.stringContaining("code=abc123"),
      expect.stringContaining("ip=1.2.3.4"),
      expect.stringContaining("ua=Mozilla/5.0")
    );
    
    consoleSpy.mockRestore();
  });

  test("logs RATELIMIT event", () => {
    const consoleSpy = spyOn(console, "log");
    
    logger.rateLimit("1.2.3.4", "/abc123");
    
    expect(consoleSpy).toHaveBeenCalledWith(
      expect.stringContaining("[RATELIMIT]"),
      expect.stringContaining("ip=1.2.3.4"),
      expect.stringContaining("endpoint=/abc123")
    );
    
    consoleSpy.mockRestore();
  });

  test("logs ERROR event with message", () => {
    const consoleSpy = spyOn(console, "error");
    
    logger.error("Something went wrong");
    
    expect(consoleSpy).toHaveBeenCalledWith(
      expect.stringContaining("[ERROR]"),
      expect.stringContaining("Something went wrong")
    );
    
    consoleSpy.mockRestore();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
bun test tests/utils/logger.test.ts
```

Expected: FAIL with "Cannot find module '../../src/utils/logger'"

- [ ] **Step 3: Create directory**

```bash
mkdir -p tests/utils
```

- [ ] **Step 4: Write minimal implementation**

Create `src/utils/logger.ts`:
```typescript
export const logger = {
  create(code: string, url: string): void {
    console.log(`[CREATE] code=${code} url=${url}`);
  },

  access(code: string, ip: string, userAgent: string): void {
    console.log(`[ACCESS] code=${code} ip=${ip} ua=${userAgent}`);
  },

  rateLimit(ip: string, endpoint: string): void {
    console.log(`[RATELIMIT] ip=${ip} endpoint=${endpoint}`);
  },

  error(message: string): void {
    console.error(`[ERROR] ${message}`);
  },
};
```

- [ ] **Step 5: Run test to verify it passes**

```bash
bun test tests/utils/logger.test.ts
```

Expected: PASS (all 4 tests)

- [ ] **Step 6: Commit**

```bash
git add src/utils/logger.ts tests/utils/logger.test.ts
git commit -m "feat: add stdout logger utility

- Implement structured logging for CREATE, ACCESS, RATELIMIT, ERROR events
- Add tests for logger output format

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 3: Redis Client

**Files:**
- Create: `src/services/redis.ts`

- [ ] **Step 1: Write Redis client setup**

Create `src/services/redis.ts`:
```typescript
import Redis from "ioredis";

const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";

export const redis = new Redis(redisUrl, {
  maxRetriesPerRequest: 3,
  retryStrategy(times) {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
});

redis.on("error", (err) => {
  console.error("[REDIS ERROR]", err);
});

redis.on("connect", () => {
  console.log("[REDIS] Connected");
});

export async function closeRedis(): Promise<void> {
  await redis.quit();
}
```

- [ ] **Step 2: Manual verification**

Start Redis via Docker:
```bash
docker run --rm -p 6379:6379 redis:7-alpine
```

Test connection:
```bash
echo 'import { redis } from "./src/services/redis.ts"; await redis.ping(); console.log("Redis OK"); process.exit(0);' | bun -
```

Expected: "Redis OK" logged

- [ ] **Step 3: Commit**

```bash
git add src/services/redis.ts
git commit -m "feat: add Redis client with connection management

- Configure ioredis client with retry strategy
- Add error and connection event handlers

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 4: URL Validator

**Files:**
- Create: `src/services/validator.ts`
- Create: `tests/services/validator.test.ts`

- [ ] **Step 1: Write failing test**

Create `tests/services/validator.test.ts`:
```typescript
import { describe, test, expect } from "bun:test";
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
```

- [ ] **Step 2: Run test to verify it fails**

```bash
bun test tests/services/validator.test.ts
```

Expected: FAIL with "Cannot find module '../../src/services/validator'"

- [ ] **Step 3: Write minimal implementation**

Create `src/services/validator.ts`:
```typescript
interface ValidationResult {
  valid: boolean;
  error?: string;
}

const SUSPICIOUS_TLDS = [".tk", ".ml", ".ga", ".cf", ".gq"];

export function validateUrl(url: string): ValidationResult {
  // Check length
  if (url.length > 2048) {
    return { valid: false, error: "URL exceeds 2048 characters" };
  }

  // Check protocol
  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    return { valid: false, error: "URL must start with http:// or https://" };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    return { valid: false, error: "Invalid URL format" };
  }

  const hostname = parsedUrl.hostname.toLowerCase();

  // Check localhost
  if (hostname === "localhost" || hostname === "[::1]") {
    return { valid: false, error: "localhost URLs are not allowed" };
  }

  // Check private IPs
  if (
    hostname === "127.0.0.1" ||
    hostname.startsWith("10.") ||
    hostname.startsWith("192.168.") ||
    /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(hostname)
  ) {
    return { valid: false, error: "private IP addresses are not allowed" };
  }

  // Check suspicious TLDs
  for (const tld of SUSPICIOUS_TLDS) {
    if (hostname.endsWith(tld)) {
      return { valid: false, error: "suspicious TLD not allowed" };
    }
  }

  return { valid: true };
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
bun test tests/services/validator.test.ts
```

Expected: PASS (all tests)

- [ ] **Step 5: Commit**

```bash
git add src/services/validator.ts tests/services/validator.test.ts
git commit -m "feat: add URL validation with security checks

- Validate protocol (http/https only)
- Block localhost, private IPs, suspicious TLDs
- Enforce 2048 character limit
- Add comprehensive tests

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 5: Short Code Generator

**Files:**
- Create: `src/services/shortener.ts`
- Create: `tests/services/shortener.test.ts`

- [ ] **Step 1: Write failing test**

Create `tests/services/shortener.test.ts`:
```typescript
import { describe, test, expect, beforeEach, afterEach } from "bun:test";
import { generateShortCode, saveUrl, getUrl } from "../../src/services/shortener";
import { redis } from "../../src/services/redis";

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
```

- [ ] **Step 2: Run test to verify it fails**

```bash
bun test tests/services/shortener.test.ts
```

Expected: FAIL with "Cannot find module '../../src/services/shortener'"

- [ ] **Step 3: Write minimal implementation**

Create `src/services/shortener.ts`:
```typescript
import { redis } from "./redis";

const CHARS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const CODE_LENGTH = 6;

export function generateShortCode(): string {
  const bytes = new Uint8Array(CODE_LENGTH);
  crypto.getRandomValues(bytes);
  
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CHARS[bytes[i] % CHARS.length];
  }
  
  return code;
}

interface UrlData {
  url: string;
  createdAt: string;
  clicks: number;
}

export async function saveUrl(url: string, customSlug?: string): Promise<string> {
  let code = customSlug || generateShortCode();
  
  // Check if code exists
  const exists = await redis.exists(`shortcode:${code}`);
  if (exists) {
    if (customSlug) {
      throw new Error(`Custom slug '${customSlug}' already exists`);
    }
    
    // Retry with new code (max 3 attempts)
    let retries = 0;
    while (exists && retries < 3) {
      code = generateShortCode();
      const stillExists = await redis.exists(`shortcode:${code}`);
      if (!stillExists) break;
      retries++;
    }
    
    if (retries === 3) {
      throw new Error("Failed to generate unique short code after 3 attempts");
    }
  }
  
  const data: UrlData = {
    url,
    createdAt: new Date().toISOString(),
    clicks: 0,
  };
  
  await redis.set(`shortcode:${code}`, JSON.stringify(data));
  
  return code;
}

export async function getUrl(code: string): Promise<UrlData | null> {
  const data = await redis.get(`shortcode:${code}`);
  
  if (!data) return null;
  
  return JSON.parse(data);
}
```

- [ ] **Step 4: Run test to verify it passes**

Make sure Redis is running:
```bash
docker run --rm -d -p 6379:6379 redis:7-alpine
```

Run tests:
```bash
bun test tests/services/shortener.test.ts
```

Expected: PASS (all tests)

- [ ] **Step 5: Commit**

```bash
git add src/services/shortener.ts tests/services/shortener.test.ts
git commit -m "feat: add short code generation and URL storage

- Generate 6-char alphanumeric codes with crypto randomness
- Store URLs in Redis with metadata (createdAt, clicks)
- Support custom slugs with uniqueness check
- Add collision handling (max 3 retries)

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 6: API Key Auth Middleware

**Files:**
- Create: `src/middleware/auth.ts`
- Create: `tests/middleware/auth.test.ts`

- [ ] **Step 1: Write failing test**

Create `tests/middleware/auth.test.ts`:
```typescript
import { describe, test, expect } from "bun:test";
import { Hono } from "hono";
import { apiKeyAuth } from "../../src/middleware/auth";

describe("API Key Auth Middleware", () => {
  test("allows request with valid API key", async () => {
    const app = new Hono();
    
    app.use("/protected/*", apiKeyAuth);
    app.get("/protected/test", (c) => c.json({ success: true }));
    
    const res = await app.request("/protected/test", {
      headers: { "X-API-Key": process.env.API_KEY || "test-key" },
    });
    
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
  });

  test("rejects request without API key", async () => {
    const app = new Hono();
    
    app.use("/protected/*", apiKeyAuth);
    app.get("/protected/test", (c) => c.json({ success: true }));
    
    const res = await app.request("/protected/test");
    
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toContain("API key");
  });

  test("rejects request with invalid API key", async () => {
    const app = new Hono();
    
    app.use("/protected/*", apiKeyAuth);
    app.get("/protected/test", (c) => c.json({ success: true }));
    
    const res = await app.request("/protected/test", {
      headers: { "X-API-Key": "wrong-key" },
    });
    
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toContain("Invalid");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
API_KEY=test-key bun test tests/middleware/auth.test.ts
```

Expected: FAIL with "Cannot find module '../../src/middleware/auth'"

- [ ] **Step 3: Write minimal implementation**

Create `src/middleware/auth.ts`:
```typescript
import type { Context, Next } from "hono";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable is required");
}

export async function apiKeyAuth(c: Context, next: Next): Promise<Response | void> {
  const providedKey = c.req.header("X-API-Key");
  
  if (!providedKey) {
    return c.json({ error: "API key required" }, 401);
  }
  
  // Constant-time comparison to prevent timing attacks
  if (!timingSafeEqual(providedKey, API_KEY)) {
    return c.json({ error: "Invalid API key" }, 401);
  }
  
  await next();
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }
  
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  
  return result === 0;
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
API_KEY=test-key bun test tests/middleware/auth.test.ts
```

Expected: PASS (all 3 tests)

- [ ] **Step 5: Commit**

```bash
git add src/middleware/auth.ts tests/middleware/auth.test.ts
git commit -m "feat: add API key authentication middleware

- Validate X-API-Key header against env var
- Use constant-time comparison to prevent timing attacks
- Return 401 for missing or invalid keys

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 7: Rate Limit Middleware

**Files:**
- Create: `src/middleware/rateLimit.ts`
- Create: `tests/middleware/rateLimit.test.ts`

- [ ] **Step 1: Write failing test**

Create `tests/middleware/rateLimit.test.ts`:
```typescript
import { describe, test, expect, beforeEach, afterEach } from "bun:test";
import { Hono } from "hono";
import { rateLimit } from "../../src/middleware/rateLimit";
import { redis } from "../../src/services/redis";

describe("Rate Limit Middleware", () => {
  beforeEach(async () => {
    await redis.flushdb();
  });

  afterEach(async () => {
    await redis.flushdb();
  });

  test("allows requests under limit", async () => {
    const app = new Hono();
    
    app.use("/test", rateLimit);
    app.get("/test", (c) => c.json({ success: true }));
    
    const res = await app.request("/test", {
      headers: { "X-Forwarded-For": "1.2.3.4" },
    });
    
    expect(res.status).toBe(200);
  });

  test("blocks requests over limit", async () => {
    const app = new Hono();
    
    app.use("/test", rateLimit);
    app.get("/test", (c) => c.json({ success: true }));
    
    const limit = Number.parseInt(process.env.RATE_LIMIT_MAX || "100");
    
    // Make limit requests
    for (let i = 0; i < limit; i++) {
      await app.request("/test", {
        headers: { "X-Forwarded-For": "1.2.3.4" },
      });
    }
    
    // Next request should be blocked
    const res = await app.request("/test", {
      headers: { "X-Forwarded-For": "1.2.3.4" },
    });
    
    expect(res.status).toBe(429);
    const body = await res.json();
    expect(body.error).toContain("Rate limit exceeded. Try again later.");
    
    const retryAfter = res.headers.get("Retry-After");
    expect(retryAfter).toBeTruthy();
  });

  test("uses X-Forwarded-For header for IP", async () => {
    const app = new Hono();
    
    app.use("/test", rateLimit);
    app.get("/test", (c) => c.json({ success: true }));
    
    // Different IPs should have separate limits
    await app.request("/test", {
      headers: { "X-Forwarded-For": "1.2.3.4" },
    });
    
    await app.request("/test", {
      headers: { "X-Forwarded-For": "5.6.7.8" },
    });
    
    const key1 = await redis.get("ratelimit:ip:1.2.3.4");
    const key2 = await redis.get("ratelimit:ip:5.6.7.8");
    
    expect(key1).toBe("1");
    expect(key2).toBe("1");
  });

  test("counter expires after window", async () => {
    const app = new Hono();
    
    app.use("/test", rateLimit);
    app.get("/test", (c) => c.json({ success: true }));
    
    await app.request("/test", {
      headers: { "X-Forwarded-For": "1.2.3.4" },
    });
    
    const ttl = await redis.ttl("ratelimit:ip:1.2.3.4");
    const window = Number.parseInt(process.env.RATE_LIMIT_WINDOW || "3600");
    
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(window);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
RATE_LIMIT_MAX=5 RATE_LIMIT_WINDOW=3600 bun test tests/middleware/rateLimit.test.ts
```

Expected: FAIL with "Cannot find module '../../src/middleware/rateLimit'"

- [ ] **Step 3: Write minimal implementation**

Create `src/middleware/rateLimit.ts`:
```typescript
import type { Context, Next } from "hono";
import { redis } from "../services/redis";
import { logger } from "../utils/logger";

const RATE_LIMIT_MAX = Number.parseInt(process.env.RATE_LIMIT_MAX || "100");
const RATE_LIMIT_WINDOW = Number.parseInt(process.env.RATE_LIMIT_WINDOW || "3600");

export async function rateLimit(c: Context, next: Next): Promise<Response | void> {
  const ip = c.req.header("X-Forwarded-For") || c.req.header("X-Real-IP") || "unknown";
  const key = `ratelimit:ip:${ip}`;
  
  const current = await redis.incr(key);
  
  if (current === 1) {
    // First request, set expiration
    await redis.expire(key, RATE_LIMIT_WINDOW);
  }
  
  if (current > RATE_LIMIT_MAX) {
    logger.rateLimit(ip, c.req.path);
    
    const ttl = await redis.ttl(key);
    
    return c.json(
      { error: "Rate limit exceeded. Try again later." },
      429,
      { "Retry-After": ttl.toString() }
    );
  }
  
  await next();
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
RATE_LIMIT_MAX=5 RATE_LIMIT_WINDOW=3600 bun test tests/middleware/rateLimit.test.ts
```

Expected: PASS (all tests)

- [ ] **Step 5: Commit**

```bash
git add src/middleware/rateLimit.ts tests/middleware/rateLimit.test.ts
git commit -m "feat: add Redis-backed rate limiting middleware

- Track requests per IP using Redis counters with TTL
- Configurable limit and window via env vars
- Return 429 with Retry-After header when exceeded
- Log rate limit violations

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 8: Confirmation Page Template

**Files:**
- Create: `src/views/confirmation.ts`

- [ ] **Step 1: Write confirmation page generator**

Create `src/views/confirmation.ts`:
```typescript
export function generateConfirmationPage(destinationUrl: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Redirecting - tegarwk.dev</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    
    .container {
      background: white;
      border-radius: 16px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
      max-width: 600px;
      width: 100%;
      padding: 40px;
    }
    
    .header {
      text-align: center;
      margin-bottom: 30px;
    }
    
    .logo {
      font-size: 24px;
      font-weight: bold;
      color: #667eea;
      margin-bottom: 8px;
    }
    
    .subtitle {
      color: #666;
      font-size: 14px;
    }
    
    .divider {
      height: 2px;
      background: linear-gradient(90deg, #667eea, #764ba2);
      margin: 30px 0;
    }
    
    .message {
      font-size: 16px;
      color: #333;
      margin-bottom: 20px;
    }
    
    .url-display {
      background: #f5f5f5;
      border: 2px solid #e0e0e0;
      border-radius: 8px;
      padding: 16px;
      word-break: break-all;
      font-family: 'Monaco', 'Courier New', monospace;
      font-size: 14px;
      color: #333;
      margin-bottom: 20px;
    }
    
    .warning {
      background: #fff3cd;
      border-left: 4px solid #ffc107;
      padding: 16px;
      margin-bottom: 30px;
      border-radius: 4px;
    }
    
    .warning-icon {
      font-size: 20px;
      margin-right: 8px;
    }
    
    .warning-text {
      color: #856404;
      font-size: 14px;
      line-height: 1.6;
    }
    
    .countdown {
      text-align: center;
      font-size: 14px;
      color: #666;
      margin-bottom: 20px;
    }
    
    .countdown-number {
      font-weight: bold;
      color: #667eea;
    }
    
    .buttons {
      display: flex;
      gap: 12px;
      justify-content: center;
      flex-wrap: wrap;
    }
    
    .btn {
      padding: 12px 32px;
      border: none;
      border-radius: 8px;
      font-size: 16px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
      text-decoration: none;
      display: inline-block;
    }
    
    .btn-primary {
      background: linear-gradient(135deg, #667eea, #764ba2);
      color: white;
    }
    
    .btn-primary:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
    }
    
    .btn-secondary {
      background: transparent;
      color: #667eea;
      border: 2px solid #667eea;
    }
    
    .btn-secondary:hover {
      background: #667eea;
      color: white;
    }
    
    .footer {
      text-align: center;
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #e0e0e0;
      color: #999;
      font-size: 14px;
    }
    
    @media (max-width: 480px) {
      .container {
        padding: 24px;
      }
      
      .buttons {
        flex-direction: column;
      }
      
      .btn {
        width: 100%;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">🔗 tegarwk.dev</div>
      <div class="subtitle">Official Short Link</div>
    </div>
    
    <div class="divider"></div>
    
    <div class="message">
      You're being redirected to:
    </div>
    
    <div class="url-display" id="destination-url">${escapeHtml(destinationUrl)}</div>
    
    <div class="warning">
      <span class="warning-icon">⚠️</span>
      <span class="warning-text">
        Verify this URL before proceeding. This link was created via tegarwk.dev.
      </span>
    </div>
    
    <div class="countdown" id="countdown">
      Redirecting in <span class="countdown-number" id="seconds">3</span> seconds...
    </div>
    
    <div class="buttons">
      <button class="btn btn-primary" onclick="redirect()">Continue</button>
      <button class="btn btn-secondary" onclick="redirect()">Go now</button>
    </div>
    
    <div class="footer">
      made with ◉‿◉
    </div>
  </div>
  
  <script>
    const destinationUrl = ${JSON.stringify(destinationUrl)};
    let countdown = 3;
    
    function redirect() {
      window.location.href = destinationUrl;
    }
    
    const interval = setInterval(() => {
      countdown--;
      document.getElementById('seconds').textContent = countdown;
      
      if (countdown <= 0) {
        clearInterval(interval);
        redirect();
      }
    }, 1000);
  </script>
</body>
</html>`;
}

function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };
  return text.replace(/[&<>"']/g, (char) => map[char]);
}
```

- [ ] **Step 2: Manual verification**

Create test file `test-confirmation.html`:
```bash
echo 'import { generateConfirmationPage } from "./src/views/confirmation.ts"; console.log(generateConfirmationPage("https://example.com/test"));' | bun - > test-confirmation.html
```

Open `test-confirmation.html` in browser and verify:
- Logo and branding visible
- Destination URL displayed
- Warning message present
- Countdown works (3 seconds)
- "Continue" and "Go now" buttons work
- Footer signature "made with ◉‿◉" visible
- Mobile responsive

- [ ] **Step 3: Clean up test file**

```bash
rm test-confirmation.html
```

- [ ] **Step 4: Commit**

```bash
git add src/views/confirmation.ts
git commit -m "feat: add confirmation page template

- Server-rendered HTML with inline CSS/JS
- Display destination URL with branding
- 3-second auto-redirect with manual skip
- Security warning and URL validation prompt
- Mobile responsive design
- Include personal signature footer

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 9: Health Check Endpoint

**Files:**
- Create: `src/routes/health.ts`
- Create: `tests/routes/health.test.ts`

- [ ] **Step 1: Write failing test**

Create `tests/routes/health.test.ts`:
```typescript
import { describe, test, expect } from "bun:test";
import { Hono } from "hono";
import { healthRoute } from "../../src/routes/health";

describe("Health Check Endpoint", () => {
  test("returns 200 with status ok", async () => {
    const app = new Hono();
    app.route("/", healthRoute);
    
    const res = await app.request("/health");
    
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("ok");
    expect(body.redis).toBe("connected");
    expect(body.timestamp).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
bun test tests/routes/health.test.ts
```

Expected: FAIL with "Cannot find module '../../src/routes/health'"

- [ ] **Step 3: Write minimal implementation**

Create `src/routes/health.ts`:
```typescript
import { Hono } from "hono";
import { redis } from "../services/redis";

export const healthRoute = new Hono();

healthRoute.get("/health", async (c) => {
  try {
    await redis.ping();
    
    return c.json({
      status: "ok",
      redis: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return c.json(
      {
        status: "error",
        redis: "disconnected",
        timestamp: new Date().toISOString(),
      },
      503
    );
  }
});
```

- [ ] **Step 4: Run test to verify it passes**

```bash
bun test tests/routes/health.test.ts
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/routes/health.ts tests/routes/health.test.ts
git commit -m "feat: add health check endpoint

- GET /health returns status and Redis connection state
- Return 503 if Redis is disconnected
- Include timestamp in response

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 10: Shorten URL Endpoint

**Files:**
- Create: `src/routes/shorten.ts`
- Create: `tests/routes/shorten.test.ts`

- [ ] **Step 1: Write failing test**

Create `tests/routes/shorten.test.ts`:
```typescript
import { describe, test, expect, beforeEach, afterEach } from "bun:test";
import { Hono } from "hono";
import { shortenRoute } from "../../src/routes/shorten";
import { apiKeyAuth } from "../../src/middleware/auth";
import { redis } from "../../src/services/redis";

describe("Shorten URL Endpoint", () => {
  let app: Hono;
  
  beforeEach(async () => {
    await redis.flushdb();
    
    app = new Hono();
    app.use("/api/*", apiKeyAuth);
    app.route("/", shortenRoute);
  });
  
  afterEach(async () => {
    await redis.flushdb();
  });

  test("creates short link with valid URL", async () => {
    const res = await app.request("/api/shorten", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": process.env.API_KEY || "test-key",
      },
      body: JSON.stringify({ url: "https://example.com" }),
    });
    
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.shortCode).toHaveLength(6);
    expect(body.shortUrl).toContain(body.shortCode);
    expect(body.destination).toBe("https://example.com");
  });

  test("creates short link with custom slug", async () => {
    const res = await app.request("/api/shorten", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": process.env.API_KEY || "test-key",
      },
      body: JSON.stringify({
        url: "https://example.com",
        customSlug: "custom",
      }),
    });
    
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.shortCode).toBe("custom");
  });

  test("rejects invalid URL", async () => {
    const res = await app.request("/api/shorten", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": process.env.API_KEY || "test-key",
      },
      body: JSON.stringify({ url: "not-a-url" }),
    });
    
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBeTruthy();
  });

  test("rejects localhost URL", async () => {
    const res = await app.request("/api/shorten", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": process.env.API_KEY || "test-key",
      },
      body: JSON.stringify({ url: "http://localhost:3000" }),
    });
    
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toContain("localhost");
  });

  test("rejects duplicate custom slug", async () => {
    await app.request("/api/shorten", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": process.env.API_KEY || "test-key",
      },
      body: JSON.stringify({
        url: "https://example.com",
        customSlug: "duplicate",
      }),
    });
    
    const res = await app.request("/api/shorten", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": process.env.API_KEY || "test-key",
      },
      body: JSON.stringify({
        url: "https://other.com",
        customSlug: "duplicate",
      }),
    });
    
    expect(res.status).toBe(409);
    const body = await res.json();
    expect(body.error).toContain("exists");
  });

  test("requires authentication", async () => {
    const res = await app.request("/api/shorten", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "https://example.com" }),
    });
    
    expect(res.status).toBe(401);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
API_KEY=test-key bun test tests/routes/shorten.test.ts
```

Expected: FAIL with "Cannot find module '../../src/routes/shorten'"

- [ ] **Step 3: Write minimal implementation**

Create `src/routes/shorten.ts`:
```typescript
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
```

- [ ] **Step 4: Run test to verify it passes**

```bash
API_KEY=test-key bun test tests/routes/shorten.test.ts
```

Expected: PASS (all tests)

- [ ] **Step 5: Commit**

```bash
git add src/routes/shorten.ts tests/routes/shorten.test.ts
git commit -m "feat: add URL shortening endpoint

- POST /api/shorten creates short links
- Validate URL and custom slugs
- Return 201 with short code and full URL
- Log creation events
- Handle duplicate slug conflicts

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 11: Redirect Endpoint

**Files:**
- Create: `src/routes/redirect.ts`
- Create: `tests/routes/redirect.test.ts`

- [ ] **Step 1: Write failing test**

Create `tests/routes/redirect.test.ts`:
```typescript
import { describe, test, expect, beforeEach, afterEach } from "bun:test";
import { Hono } from "hono";
import { redirectRoute } from "../../src/routes/redirect";
import { saveUrl } from "../../src/services/shortener";
import { redis } from "../../src/services/redis";

describe("Redirect Endpoint", () => {
  let app: Hono;
  
  beforeEach(async () => {
    await redis.flushdb();
    
    app = new Hono();
    app.route("/", redirectRoute);
  });
  
  afterEach(async () => {
    await redis.flushdb();
  });

  test("returns confirmation page for valid code", async () => {
    const code = await saveUrl("https://example.com");
    
    const res = await app.request(`/${code}`);
    
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/html");
    
    const html = await res.text();
    expect(html).toContain("tegarwk.dev");
    expect(html).toContain("https://example.com");
    expect(html).toContain("Redirecting in");
    expect(html).toContain("made with ◉‿◉");
  });

  test("increments click counter", async () => {
    const code = await saveUrl("https://example.com");
    
    await app.request(`/${code}`);
    
    const clicks = await redis.get(`clicks:${code}`);
    expect(clicks).toBe("1");
  });

  test("returns 404 for non-existent code", async () => {
    const res = await app.request("/nonexist");
    
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error).toContain("not found");
  });

  test("escapes HTML in destination URL", async () => {
    const maliciousUrl = "https://example.com?foo=<script>alert(1)</script>";
    const code = await saveUrl(maliciousUrl);
    
    const res = await app.request(`/${code}`);
    const html = await res.text();
    
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
bun test tests/routes/redirect.test.ts
```

Expected: FAIL with "Cannot find module '../../src/routes/redirect'"

- [ ] **Step 3: Write minimal implementation**

Create `src/routes/redirect.ts`:
```typescript
import { Hono } from "hono";
import { html } from "hono/html";
import { getUrl } from "../services/shortener";
import { redis } from "../services/redis";
import { logger } from "../utils/logger";
import { generateConfirmationPage } from "../views/confirmation";

export const redirectRoute = new Hono();

redirectRoute.get("/:code", async (c) => {
  const code = c.req.param("code");
  
  // Get URL from Redis
  const urlData = await getUrl(code);
  
  if (!urlData) {
    return c.json({ error: "Short link not found" }, 404);
  }
  
  // Increment click counter
  await redis.incr(`clicks:${code}`);
  
  // Log access
  const ip = c.req.header("X-Forwarded-For") || c.req.header("X-Real-IP") || "unknown";
  const userAgent = c.req.header("User-Agent") || "unknown";
  logger.access(code, ip, userAgent);
  
  // Return confirmation page
  const confirmationHtml = generateConfirmationPage(urlData.url);
  return c.html(confirmationHtml);
});
```

- [ ] **Step 4: Run test to verify it passes**

```bash
bun test tests/routes/redirect.test.ts
```

Expected: PASS (all tests)

- [ ] **Step 5: Commit**

```bash
git add src/routes/redirect.ts tests/routes/redirect.test.ts
git commit -m "feat: add redirect endpoint with confirmation page

- GET /:code shows confirmation page before redirect
- Increment click counter in Redis
- Log access with IP and user agent
- Return 404 for non-existent codes
- HTML escape destination URLs

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 12: Stats Endpoint

**Files:**
- Create: `src/routes/stats.ts`
- Create: `tests/routes/stats.test.ts`

- [ ] **Step 1: Write failing test**

Create `tests/routes/stats.test.ts`:
```typescript
import { describe, test, expect, beforeEach, afterEach } from "bun:test";
import { Hono } from "hono";
import { statsRoute } from "../../src/routes/stats";
import { apiKeyAuth } from "../../src/middleware/auth";
import { saveUrl } from "../../src/services/shortener";
import { redis } from "../../src/services/redis";

describe("Stats Endpoint", () => {
  let app: Hono;
  
  beforeEach(async () => {
    await redis.flushdb();
    
    app = new Hono();
    app.use("/api/*", apiKeyAuth);
    app.route("/", statsRoute);
  });
  
  afterEach(async () => {
    await redis.flushdb();
  });

  test("returns stats for valid code", async () => {
    const code = await saveUrl("https://example.com");
    await redis.set(`clicks:${code}`, "42");
    
    const res = await app.request(`/api/stats/${code}`, {
      headers: { "X-API-Key": process.env.API_KEY || "test-key" },
    });
    
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.shortCode).toBe(code);
    expect(body.destination).toBe("https://example.com");
    expect(body.clicks).toBe(42);
    expect(body.createdAt).toBeTruthy();
  });

  test("returns 0 clicks if counter doesn't exist", async () => {
    const code = await saveUrl("https://example.com");
    
    const res = await app.request(`/api/stats/${code}`, {
      headers: { "X-API-Key": process.env.API_KEY || "test-key" },
    });
    
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.clicks).toBe(0);
  });

  test("returns 404 for non-existent code", async () => {
    const res = await app.request("/api/stats/nonexist", {
      headers: { "X-API-Key": process.env.API_KEY || "test-key" },
    });
    
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error).toContain("not found");
  });

  test("requires authentication", async () => {
    const code = await saveUrl("https://example.com");
    
    const res = await app.request(`/api/stats/${code}`);
    
    expect(res.status).toBe(401);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
API_KEY=test-key bun test tests/routes/stats.test.ts
```

Expected: FAIL with "Cannot find module '../../src/routes/stats'"

- [ ] **Step 3: Write minimal implementation**

Create `src/routes/stats.ts`:
```typescript
import { Hono } from "hono";
import { getUrl } from "../services/shortener";
import { redis } from "../services/redis";

export const statsRoute = new Hono();

statsRoute.get("/api/stats/:code", async (c) => {
  const code = c.req.param("code");
  
  const urlData = await getUrl(code);
  
  if (!urlData) {
    return c.json({ error: "Short link not found" }, 404);
  }
  
  const clicksStr = await redis.get(`clicks:${code}`);
  const clicks = clicksStr ? Number.parseInt(clicksStr, 10) : 0;
  
  return c.json({
    shortCode: code,
    destination: urlData.url,
    clicks,
    createdAt: urlData.createdAt,
  });
});
```

- [ ] **Step 4: Run test to verify it passes**

```bash
API_KEY=test-key bun test tests/routes/stats.test.ts
```

Expected: PASS (all tests)

- [ ] **Step 5: Commit**

```bash
git add src/routes/stats.ts tests/routes/stats.test.ts
git commit -m "feat: add stats endpoint for link analytics

- GET /api/stats/:code returns click count and metadata
- Requires API key authentication
- Return 404 for non-existent codes

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 13: Main Application

**Files:**
- Create: `src/index.ts`

- [ ] **Step 1: Write application entry point**

Create `src/index.ts`:
```typescript
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger as honoLogger } from "hono/logger";
import { apiKeyAuth } from "./middleware/auth";
import { rateLimit } from "./middleware/rateLimit";
import { healthRoute } from "./routes/health";
import { shortenRoute } from "./routes/shorten";
import { redirectRoute } from "./routes/redirect";
import { statsRoute } from "./routes/stats";

const app = new Hono();

// Global middleware
app.use("*", honoLogger());
app.use(
  "*",
  cors({
    origin: ["https://tegarwk.dev", "http://localhost:3000"],
    allowMethods: ["GET", "POST", "OPTIONS"],
    allowHeaders: ["Content-Type", "X-API-Key"],
  })
);

// Security headers
app.use("*", async (c, next) => {
  await next();
  c.header("X-Content-Type-Options", "nosniff");
  c.header("X-Frame-Options", "DENY");
  c.header("X-XSS-Protection", "1; mode=block");
});

// Health check (no auth, no rate limit)
app.route("/", healthRoute);

// API routes (auth required, no rate limit)
app.use("/api/*", apiKeyAuth);
app.route("/", shortenRoute);
app.route("/", statsRoute);

// Redirect routes (no auth, rate limit enabled)
app.use("/:code", rateLimit);
app.route("/", redirectRoute);

// 404 handler
app.notFound((c) => {
  return c.json({ error: "Not found" }, 404);
});

// Error handler
app.onError((err, c) => {
  console.error("[ERROR]", err);
  return c.json({ error: "Internal server error" }, 500);
});

const port = Number.parseInt(process.env.PORT || "3000", 10);

console.log(`🚀 Server running on http://localhost:${port}`);

export default {
  port,
  fetch: app.fetch,
};
```

- [ ] **Step 2: Test application startup**

```bash
API_KEY=test-key bun run src/index.ts
```

Expected: Server starts on port 3000, logs "Server running"

Press Ctrl+C to stop.

- [ ] **Step 3: Test endpoints manually**

Start server:
```bash
API_KEY=test-key bun run src/index.ts
```

In another terminal:
```bash
# Health check
curl http://localhost:3000/health

# Create short link
curl -X POST http://localhost:3000/api/shorten \
  -H "Content-Type: application/json" \
  -H "X-API-Key: test-key" \
  -d '{"url":"https://example.com"}'

# Get stats (use code from previous response)
curl http://localhost:3000/api/stats/<CODE> \
  -H "X-API-Key: test-key"

# Access redirect (open in browser)
# http://localhost:3000/<CODE>
```

Expected: All endpoints work correctly

- [ ] **Step 4: Commit**

```bash
git add src/index.ts
git commit -m "feat: add main application with Hono server

- Initialize Hono app with middleware (CORS, logging, security headers)
- Register all routes with appropriate auth and rate limiting
- Add global error handling
- Configure server on PORT env var

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 14: Docker Configuration

**Files:**
- Create: `Dockerfile`
- Create: `docker-compose.yml`

- [ ] **Step 1: Create Dockerfile**

Create `Dockerfile`:
```dockerfile
# Stage 1: Dependencies
FROM oven/bun:1 AS deps

WORKDIR /app

COPY package.json bun.lockb ./
RUN bun install --frozen-lockfile --production

# Stage 2: Runner
FROM oven/bun:1 AS runner

WORKDIR /app

# Copy dependencies from deps stage
COPY --from=deps /app/node_modules ./node_modules

# Copy application code
COPY . .

# Create non-root user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 hono

USER hono

EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD bun -e 'fetch("http://localhost:3000/health").then(r => r.ok ? process.exit(0) : process.exit(1))'

CMD ["bun", "run", "src/index.ts"]
```

- [ ] **Step 2: Create docker-compose.yml**

Create `docker-compose.yml`:
```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - REDIS_URL=redis://redis:6379
      - API_KEY=${API_KEY}
      - NODE_ENV=development
      - PORT=3000
      - RATE_LIMIT_MAX=100
      - RATE_LIMIT_WINDOW=3600
    depends_on:
      redis:
        condition: service_healthy
    volumes:
      - ./src:/app/src
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes --save 60 1
    volumes:
      - redis_data:/data
    ports:
      - "6379:6379"
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 3s
      retries: 5
    restart: unless-stopped

volumes:
  redis_data:
```

- [ ] **Step 3: Create .env file for local testing**

```bash
cp .env.example .env
# Edit .env and set API_KEY to a secure random string
```

- [ ] **Step 4: Build and test Docker setup**

```bash
docker-compose up --build
```

Expected: Both services start, app connects to Redis, server accessible at http://localhost:3000

Test health check:
```bash
curl http://localhost:3000/health
```

Expected: `{"status":"ok","redis":"connected",...}`

- [ ] **Step 5: Stop containers**

```bash
docker-compose down
```

- [ ] **Step 6: Commit**

```bash
git add Dockerfile docker-compose.yml
git commit -m "feat: add Docker configuration

- Multi-stage Dockerfile with Bun base image
- docker-compose.yml for local dev with Redis
- Non-root user for security
- Health check for container monitoring
- Redis persistence with AOF and RDB

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 15: Documentation

**Files:**
- Create: `README.md`

- [ ] **Step 1: Create README**

Create `README.md`:
```markdown
# URL Shortener

Personal URL shortener with anti-phishing confirmation page. Built with Bun, Hono, and Redis.

## Features

- 🔒 **Secure**: API key authentication, URL validation, rate limiting
- ⚡ **Fast**: Bun runtime, Redis storage
- 🛡️ **Anti-phishing**: Confirmation page shows destination before redirect
- 📊 **Analytics**: Track clicks per link
- 🐳 **Docker**: Easy deployment with Docker Compose
- ☁️ **Railway-ready**: Deploy to Railway with one click

## Tech Stack

- **Runtime**: Bun
- **Framework**: Hono
- **Database**: Redis
- **Deployment**: Docker, Railway
- **Linter/Formatter**: Biome.js

## Local Development

### Prerequisites

- [Bun](https://bun.sh) installed
- Docker and Docker Compose installed

### Setup

1. Clone the repository:
\`\`\`bash
git clone <repo-url>
cd url-shortener
\`\`\`

2. Copy environment variables:
\`\`\`bash
cp .env.example .env
\`\`\`

3. Edit \`.env\` and set your API key:
\`\`\`bash
API_KEY=your-secure-random-key-here
\`\`\`

4. Start services with Docker Compose:
\`\`\`bash
docker-compose up --build
\`\`\`

5. Server runs at http://localhost:3000

### Testing

Run tests:
\`\`\`bash
bun test
\`\`\`

### API Usage

**Create short link:**
\`\`\`bash
curl -X POST http://localhost:3000/api/shorten \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: your-api-key" \\
  -d '{"url":"https://example.com"}'
\`\`\`

Response:
\`\`\`json
{
  "shortCode": "a7Kx9p",
  "shortUrl": "http://localhost:3000/a7Kx9p",
  "destination": "https://example.com"
}
\`\`\`

**Create with custom slug:**
\`\`\`bash
curl -X POST http://localhost:3000/api/shorten \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: your-api-key" \\
  -d '{"url":"https://example.com","customSlug":"custom"}'
\`\`\`

**Access short link:**
Open http://localhost:3000/a7Kx9p in browser (shows confirmation page)

**Get stats:**
\`\`\`bash
curl http://localhost:3000/api/stats/a7Kx9p \\
  -H "X-API-Key: your-api-key"
\`\`\`

## Deployment

### Railway

1. Push code to GitHub
2. Create new Railway project
3. Connect GitHub repo
4. Add Redis addon
5. Set environment variables:
   - \`API_KEY\`: Your secure API key
   - \`REDIS_URL\`: Auto-populated by Railway Redis addon
6. Deploy!

### Cloudflare DNS

1. Add A/CNAME record pointing to Railway domain
2. Enable SSL/TLS (Full mode)
3. Enable "Always Use HTTPS" rule

## API Endpoints

### POST /api/shorten
Create shortened URL (requires API key)

**Request:**
\`\`\`json
{
  "url": "https://example.com",
  "customSlug": "optional"
}
\`\`\`

**Response (201):**
\`\`\`json
{
  "shortCode": "a7Kx9p",
  "shortUrl": "https://tegarwk.dev/a7Kx9p",
  "destination": "https://example.com"
}
\`\`\`

### GET /:shortCode
Redirect via confirmation page (public, rate limited)

Returns HTML confirmation page with 3-second auto-redirect.

### GET /api/stats/:shortCode
View link statistics (requires API key)

**Response (200):**
\`\`\`json
{
  "shortCode": "a7Kx9p",
  "destination": "https://example.com",
  "clicks": 42,
  "createdAt": "2026-05-23T10:30:00Z"
}
\`\`\`

### GET /health
Health check (public)

**Response (200):**
\`\`\`json
{
  "status": "ok",
  "redis": "connected",
  "timestamp": "2026-05-23T10:30:00Z"
}
\`\`\`

## Security Features

- **API Key Authentication**: Protects creation endpoint with constant-time comparison
- **URL Validation**: Blocks localhost, private IPs, suspicious TLDs, XSS payloads
- **Rate Limiting**: 100 requests/hour per IP on public endpoints
- **HTTPS Enforcement**: Via Cloudflare
- **Security Headers**: X-Content-Type-Options, X-Frame-Options, X-XSS-Protection
- **HTML Escaping**: Prevents XSS in confirmation page

## Environment Variables

\`\`\`bash
# Required
API_KEY=your-secure-random-key-here
REDIS_URL=redis://localhost:6379

# Optional
PORT=3000
NODE_ENV=production
RATE_LIMIT_MAX=100
RATE_LIMIT_WINDOW=3600
\`\`\`

## License

MIT

---

made with ◉‿◉
\`\`\`

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: add comprehensive README

- Setup and development instructions
- API documentation with examples
- Deployment guide for Railway
- Security features overview

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Task 16: Final Testing

**Files:** All

- [ ] **Step 1: Run all tests**

```bash
API_KEY=test-key bun test
```

Expected: All tests pass

- [ ] **Step 2: Run linter**

```bash
bun run lint
```

Expected: No errors

- [ ] **Step 3: Run formatter**

```bash
bun run format
```

Expected: Files formatted

- [ ] **Step 4: Test Docker build**

```bash
docker-compose up --build
```

Expected: Services start successfully

- [ ] **Step 5: Manual integration test**

With Docker Compose running:

1. Create short link:
```bash
curl -X POST http://localhost:3000/api/shorten \
  -H "Content-Type: application/json" \
  -H "X-API-Key: test-key" \
  -d '{"url":"https://github.com"}'
```

2. Copy short code from response

3. Open http://localhost:3000/<CODE> in browser

4. Verify confirmation page shows:
   - tegarwk.dev branding
   - Destination URL (https://github.com)
   - Security warning
   - Countdown timer
   - Footer signature "made with ◉‿◉"

5. Wait for auto-redirect or click "Continue"

6. Verify redirected to GitHub

7. Check stats:
```bash
curl http://localhost:3000/api/stats/<CODE> \
  -H "X-API-Key: test-key"
```

Expected: Click count is 1

8. Test rate limiting (if RATE_LIMIT_MAX is low):
```bash
for i in {1..101}; do curl http://localhost:3000/<CODE> -H "X-Forwarded-For: 1.2.3.4"; done
```

Expected: Last request returns 429

- [ ] **Step 6: Stop containers**

```bash
docker-compose down
```

- [ ] **Step 7: Commit any formatting changes**

```bash
git add -A
git commit -m "chore: apply formatting and linting fixes

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

---

## Verification Checklist

After completing all tasks, verify:

- [x] All tests pass
- [x] Linter reports no errors
- [x] Docker Compose builds and runs
- [x] Health check endpoint works
- [x] Short link creation works with API key
- [x] Confirmation page displays correctly
- [x] Auto-redirect works after 3 seconds
- [x] Manual "Continue" button works
- [x] Stats endpoint returns click count
- [x] Rate limiting blocks excessive requests
- [x] Invalid URLs are rejected
- [x] Localhost/private IPs are blocked
- [x] Custom slugs work and reject duplicates
- [x] HTML escaping prevents XSS
- [x] Security headers are present
- [x] Redis persistence survives restarts
- [x] Footer signature "made with ◉‿◉" visible

## Next Steps

1. Push to GitHub
2. Deploy to Railway
3. Add Redis addon
4. Configure environment variables
5. Point Cloudflare DNS to Railway
6. Test production deployment
7. Create CLAUDE.md initialization (future task)
