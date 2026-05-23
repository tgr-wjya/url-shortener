# URL Shortener Design Specification

**Date:** 2026-05-23  
**Domain:** tegarwk.dev  
**Owner:** Tegar Wijaya Kusuma

## Overview

Personal URL shortener with anti-phishing confirmation page. Admin-only creation (API key auth), public access with rate limiting. Built for Railway deployment with Cloudflare DNS.

## Core Requirements

- **Security-first:** Prevent domain hijacking, malicious redirects, abuse
- **Admin-only creation:** API key authentication protects creation endpoint
- **Confirmation page:** Show destination URL + branding before redirect (anti-phishing)
- **Always-available:** 24/7 uptime for link clicking (Railway hosting)
- **Simple logging:** Basic click tracking without expensive cloud logging services

## Technology Stack

- **Runtime:** Bun
- **Backend Framework:** Hono
- **Database:** Redis (Railway addon or container)
- **Deployment:** Railway (Docker-based)
- **DNS:** Cloudflare (tegarwk.dev)
- **Formatter/Linter:** Biome.js

## Architecture

### Components

1. **Hono API Server**
   - Handles URL creation and redirect routing
   - API key middleware for protected endpoints
   - Rate limiting middleware for public endpoints
   - Serves confirmation page HTML

2. **Redis Database**
   - Key-value store for URL mappings
   - Rate limit counters with TTL
   - Click tracking counters
   - AOF + RDB persistence enabled

3. **Confirmation Page**
   - Static HTML/CSS/JS (no external CDNs)
   - Server-rendered via Hono's `html` helper
   - Displays destination URL + tegarwk.dev branding
   - 3-second auto-redirect with manual skip option

4. **Docker Setup**
   - Multi-stage Dockerfile (Bun base image)
   - docker-compose.yml for local dev (app + Redis)
   - Railway uses single Dockerfile + Redis addon

## API Endpoints

### POST /api/shorten
**Purpose:** Create shortened URL

**Authentication:** Required (`X-API-Key` header)

**Request Body:**
```json
{
  "url": "https://example.com",
  "customSlug": "optional-custom-code"
}
```

**Response (201):**
```json
{
  "shortCode": "a7Kx9p",
  "shortUrl": "https://tegarwk.dev/a7Kx9p",
  "destination": "https://example.com"
}
```

**Validation:**
- URL must start with `http://` or `https://`
- Block localhost, private IPs, suspicious TLDs
- Max length: 2048 characters
- Custom slug: 3-20 alphanumeric characters (optional)

**Rate Limiting:** None (authenticated endpoint)

---

### GET /:shortCode
**Purpose:** Redirect user via confirmation page

**Authentication:** None (public)

**Response:** HTML confirmation page

**Behavior:**
1. Lookup short code in Redis
2. Return 404 if not found
3. Increment click counter
4. Log access (timestamp, IP, user-agent to stdout)
5. Render confirmation page with destination URL
6. Page auto-redirects after 3 seconds (manual skip available)

**Rate Limiting:** 100 requests/hour per IP

---

### GET /api/stats/:shortCode
**Purpose:** View click statistics (future feature)

**Authentication:** Required (`X-API-Key` header)

**Response (200):**
```json
{
  "shortCode": "a7Kx9p",
  "destination": "https://example.com",
  "clicks": 42,
  "createdAt": "2026-05-23T10:30:00Z"
}
```

---

### GET /health
**Purpose:** Health check for Railway/monitoring

**Authentication:** None

**Response (200):**
```json
{
  "status": "ok",
  "redis": "connected",
  "timestamp": "2026-05-23T10:30:00Z"
}
```

## Data Model (Redis)

### URL Mappings
```
Key: shortcode:{code}
Value: JSON string
{
  "url": "https://example.com",
  "createdAt": "2026-05-23T10:30:00Z",
  "clicks": 0
}
TTL: none (permanent)
```

### Click Counters
```
Key: clicks:{code}
Type: Counter (INCR)
Value: integer
TTL: none
```

### Rate Limiting
```
Key: ratelimit:ip:{ip_address}
Type: Counter with TTL
Value: integer (request count)
TTL: 3600 seconds (1 hour)
```

### API Key Validation
```
Key: apikey:{hashed_key}
Value: "valid"
TTL: none
```

**Note:** API key stored in env var for single admin. Redis storage reserved for future multi-user support.

## Security Measures

### Authentication
- **API Key:** Stored in `API_KEY` env var
- **Header:** `X-API-Key` required on `/api/shorten`
- **Comparison:** Constant-time to prevent timing attacks
- **Response:** 401 if missing/invalid

### URL Validation
- Must start with `http://` or `https://`
- Block localhost (`127.0.0.1`, `::1`, `localhost`)
- Block private IP ranges (`10.x.x.x`, `192.168.x.x`, `172.16-31.x.x`)
- Block suspicious TLDs (`.tk`, `.ml`, `.ga`, `.cf`, `.gq`)
- Max length: 2048 characters
- Pattern check for XSS payloads (`javascript:`, `data:`, `<script>`)

### Rate Limiting
- **Implementation:** Redis counters with 1-hour TTL
- **Public endpoints:** 100 requests/hour per IP on `GET /:shortCode`
- **Authenticated endpoints:** No rate limit (trusted admin)
- **Response:** 429 with `Retry-After` header when exceeded

### Short Code Generation
- **Character set:** `a-z`, `A-Z`, `0-9` (62 characters)
- **Length:** 6 characters (56.8 billion combinations)
- **Randomness:** `crypto.getRandomValues()` via Bun
- **Collision handling:** Check Redis, regenerate if exists (max 3 retries)
- **Custom slugs:** Validate format, check uniqueness before accepting

### HTTP Security Headers
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Strict-Transport-Security: max-age=31536000` (HTTPS enforced via Cloudflare)
- CORS restricted to `https://tegarwk.dev`

### Redis Security
- No public network exposure (localhost or Railway internal network only)
- AOF + RDB persistence to prevent data loss
- No password in local dev (isolated Docker network)
- Railway Redis addon handles production security

## Confirmation Page Design

### Layout
```
+----------------------------------+
|    🔗 tegarwk.dev                |
|    Official Short Link           |
+----------------------------------+
|                                  |
|  You're being redirected to:     |
|                                  |
|  https://example.com/very/long/  |
|  path/to/destination             |
|                                  |
|  ⚠️ Verify this URL before       |
|     proceeding. This link was    |
|     created via tegarwk.dev      |
|                                  |
|  Redirecting in 3 seconds...     |
|                                  |
|  [ Continue ]  or  Go now        |
|                                  |
+----------------------------------+
|  made with ◉‿◉                   |
+----------------------------------+
```

### Behavior
1. Page loads with destination URL visible
2. 3-second countdown starts automatically
3. "Continue" button works anytime (manual override)
4. "Go now" link skips countdown immediately
5. After countdown or click: `window.location.href = destination`

### Implementation
- Server-rendered HTML via Hono's `html()` helper
- Inline CSS (no external stylesheets)
- Vanilla JavaScript for countdown timer
- No external dependencies/CDNs (security + speed)
- Mobile-responsive (viewport meta tag, flexible layout)
- Footer signature: "made with ◉‿◉" (personal branding)

## Logging Strategy

**Approach:** Stdout logging (Railway captures automatically)

**Logged Events:**
- Link creation: `[CREATE] code=a7Kx9p url=https://example.com`
- Link access: `[ACCESS] code=a7Kx9p ip=1.2.3.4 ua=Mozilla/5.0...`
- Rate limit hits: `[RATELIMIT] ip=1.2.3.4 endpoint=/a7Kx9p`
- Errors: `[ERROR] message details`

**Why stdout:**
- Railway aggregates logs in dashboard (free)
- No external logging service costs
- Searchable/filterable in Railway UI
- Sufficient for personal use volume

**Future enhancement:** Export logs to S3/Azure Blob if volume grows (batch uploads, low cost).

## Docker Configuration

### Dockerfile
```dockerfile
# Multi-stage build
FROM oven/bun:1 AS deps
WORKDIR /app
COPY package.json bun.lockb ./
RUN bun install --frozen-lockfile

FROM oven/bun:1 AS runner
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Non-root user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 hono
USER hono

EXPOSE 3000
CMD ["bun", "run", "src/index.ts"]
```

### docker-compose.yml (Local Development)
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
    depends_on:
      - redis
    volumes:
      - ./src:/app/src
  
  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes --save 60 1
    volumes:
      - redis_data:/data
    ports:
      - "6379:6379"

volumes:
  redis_data:
```

### Railway Deployment
- Push to GitHub repo
- Connect Railway to repo
- Add Redis addon (managed service)
- Set env vars: `API_KEY`, `REDIS_URL` (auto-populated by addon)
- Railway auto-builds Dockerfile on push to main
- Health checks monitor `/health` endpoint

## Environment Variables

```bash
# Required
API_KEY=your-secure-random-key-here
REDIS_URL=redis://localhost:6379  # Railway provides this automatically

# Optional
NODE_ENV=production
PORT=3000
RATE_LIMIT_MAX=100  # requests per hour
RATE_LIMIT_WINDOW=3600  # seconds
```

## Project Structure

```
url-shortener/
├── src/
│   ├── index.ts              # App entry point
│   ├── routes/
│   │   ├── shorten.ts        # POST /api/shorten
│   │   ├── redirect.ts       # GET /:shortCode
│   │   ├── stats.ts          # GET /api/stats/:shortCode
│   │   └── health.ts         # GET /health
│   ├── middleware/
│   │   ├── auth.ts           # API key validation
│   │   └── rateLimit.ts      # Rate limiting logic
│   ├── services/
│   │   ├── redis.ts          # Redis client setup
│   │   ├── shortener.ts      # Code generation + storage
│   │   └── validator.ts      # URL validation
│   ├── views/
│   │   └── confirmation.ts   # HTML template for redirect page
│   └── utils/
│       └── logger.ts         # Stdout logging helper
├── docker-compose.yml
├── Dockerfile
├── .dockerignore
├── .env.example
├── package.json
├── bunfig.toml               # Bun config
├── biome.json                # Biome.js config
├── tsconfig.json
└── README.md
```

## Testing Strategy

### Manual Testing (Initial)
- Health check: `curl http://localhost:3000/health`
- Create link: `curl -X POST -H "X-API-Key: test" -d '{"url":"https://google.com"}' http://localhost:3000/api/shorten`
- Access link: Open browser to `http://localhost:3000/{code}`
- Rate limit: Script 101 requests to verify 429 response

### Future Automated Tests (Optional)
- Unit tests for validator, code generator (Bun's built-in test runner)
- Integration tests for API endpoints (Hono test utilities)

## Deployment Checklist

1. **Local Development:**
   - Clone repo
   - Copy `.env.example` to `.env`, set `API_KEY`
   - Run `docker-compose up`
   - Test endpoints at `localhost:3000`

2. **Railway Setup:**
   - Push code to GitHub
   - Create Railway project, connect repo
   - Add Redis addon
   - Set `API_KEY` env var in Railway dashboard
   - Deploy (automatic on push to main)

3. **Cloudflare DNS:**
   - Add A/CNAME record pointing to Railway domain
   - Enable SSL/TLS (Full mode)
   - Optional: Enable "Always Use HTTPS" rule

4. **Verification:**
   - Check health endpoint: `https://tegarwk.dev/health`
   - Create test link via API
   - Access test link, verify confirmation page + redirect

## Future Enhancements (Out of Scope)

- Link expiration (TTL on Redis keys)
- Admin dashboard (web UI for link management)
- Bulk link creation API
- QR code generation for short URLs
- Advanced analytics (geolocation, referrer tracking)
- Custom domain support (multi-tenant)
- Link editing/deletion via API

## Success Criteria

- ✅ API key protects creation endpoint
- ✅ Public can access short links without auth
- ✅ Confirmation page shows destination + branding before redirect
- ✅ Rate limiting prevents abuse (100 req/hour per IP)
- ✅ URL validation blocks malicious/suspicious URLs
- ✅ Docker setup works in local dev and Railway production
- ✅ Logs visible in Railway dashboard (stdout)
- ✅ 24/7 availability (Railway free tier or $5 credit covers it)
- ✅ Domain points to Railway app via Cloudflare DNS
- ✅ HTTPS enforced, security headers present
