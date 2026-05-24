# Evil URL Lengthener Design

**Date:** 2026-05-25  
**Status:** Draft  
**Type:** Satirical/Comedy Feature

## Overview

Create satirical "evil" version of url-shortener that makes URLs comically long and sketchy instead of short and trustworthy. Personal bored project for maximum entertainment value through contrast: suspicious URLs → professional verification page.

## Goals

- Make URLs intentionally untrustworthy with excessive tracking params
- Maximum variety in generated params (50-100 random params per URL)
- Maintain professional verification page for comedic contrast
- Reuse existing infrastructure (Redis, middleware, auth)
- Zero DNS/infrastructure changes required

## Architecture

### Route Structure

New routes under `/evil/*` namespace within existing url-shortener codebase:

- **POST `/evil/make-sketchy`** — Create lengthened URL (auth required)
- **GET `/evil/trust-me-bro/:code`** — View stats (auth required)
- **GET `/evil/:code`** — Redirect via verification page (public, rate limited)

### Infrastructure Reuse

- Same Redis connection as original shortener
- Different key prefix: `evil:shortcode:{code}` vs `shortcode:{code}`
- Share middleware stack: auth, rate limiting, CORS, security headers
- Same API key authentication
- Same rate limiting rules (100 req/hour per IP on public endpoints)

## URL Lengthening Logic

### Generation Process

1. Accept destination URL via POST `/evil/make-sketchy`
2. Generate 6-character short code (same algorithm as original)
3. Store mapping in Redis under `evil:shortcode:{code}`
4. Build sketchy URL: `https://tegarwk.dev/evil/{code}?{params}`
5. Return lengthened URL to client

### Parameter Generation

**Random count:** 50-100 params per URL

**Three categories (mixed 33% each):**

1. **Corporate tracking style:**
   - `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`
   - `fbclid`, `gclid`, `msclkid`, `mc_eid`
   - Values: `dark_web`, `suspicious`, `definitely_legit`, `trust_me`, random alphanumeric strings

2. **Sketchy/scam vibes:**
   - `free_money`, `no_virus`, `click_here`, `limited_time`, `act_now`
   - `download_now`, `claim_prize`, `urgent_action`, `verify_account`
   - Values: `true`, `confirmed`, `YES`, `NOW`, `URGENT`

3. **Random gibberish:**
   - Random 4-character keys
   - Random 8-character alphanumeric values
   - Mimics broken/corrupted tracking params

**Example output:**
```
https://tegarwk.dev/evil/a7Kx9p?utm_campaign=URGENT&xK9m=pL4nR8tY&free_money=true&fbclid=IwAR2xJ9mK2pLnR8tYwQ2z&no_virus=confirmed&utm_source=dark_web&wQ2z=vB7cM3kL&click_here=NOW&gclid=Cj0KCQiA8...&limited_time=YES&vB7c=M3kLpR8t...
```

**Important:** Params are **generated on-demand**, not stored. Each request for the lengthened URL can show different params for variety. Only the code→destination mapping is stored in Redis.

## Redirect Flow

### User Journey

1. User visits `/evil/{code}?{massive-param-string}`
2. Server looks up `evil:shortcode:{code}` in Redis
3. If not found → 404 error
4. If found → serve verification/confirmation page
5. Page shows destination URL with 3-second countdown
6. Auto-redirect after countdown
7. Increment click counter in Redis

### Verification Page

**Reuse existing confirmation page template** from original shortener with zero modifications. Professional, clean, trustworthy design.

**Why:** Contrast between sketchy URL and professional verification page amplifies the comedy. Shows "even sketchy links get proper verification" satirical angle.

## Data Storage

### Redis Schema

```
Key: evil:shortcode:{code}
Value: JSON {
  "url": "https://example.com",
  "createdAt": "2026-05-25T10:30:00Z",
  "clicks": 0
}
```

**Note:** Only core data stored. Tracking params generated fresh each time, never persisted.

## API Endpoints

### POST /evil/make-sketchy

Create lengthened URL (requires API key)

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

**Validation:** Same URL validation as original (no localhost, private IPs, suspicious TLDs, XSS payloads)

### GET /evil/:code

Redirect via confirmation page (public, rate limited)

- Shows professional verification page
- 3-second countdown auto-redirect
- Increments click counter
- Rate limited: 100 requests/hour per IP

### GET /evil/trust-me-bro/:code

View link statistics (requires API key)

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

**Note:** `evilUrl` shows base path + code only (no params), since params are ephemeral.

## Implementation Notes

### File Structure

```
src/
  routes/
    evil/
      lengthen.ts      # POST /evil/make-sketchy
      redirect.ts      # GET /evil/:code  
      stats.ts         # GET /evil/trust-me-bro/:code
  services/
    evilLengthener.ts  # Core lengthening logic
    paramGenerator.ts  # Tracking param generation
```

### Code Reuse

- Reuse `src/services/redis.ts` (already exists)
- Reuse `src/middleware/auth.ts` (already exists)
- Reuse `src/middleware/rateLimit.ts` (already exists)
- Reuse confirmation page HTML template (from existing redirect route)

### New Code Required

- Evil-specific route handlers (3 files)
- Param generation service (random selection, encoding)
- Evil lengthener service (code generation, Redis storage with `evil:` prefix)

## Security Considerations

- Same API key authentication as original
- Same URL validation (prevent XSS, SSRF)
- Same rate limiting on public endpoints
- Params are cosmetic only (not executed/processed)
- All params URL-encoded to prevent injection

## Testing Strategy

- Unit tests for param generation (verify randomness, encoding)
- Unit tests for lengthener service (code generation, storage)
- Integration tests for API endpoints
- Manual testing: verify URLs look sufficiently sketchy
- Manual testing: confirm verification page maintains professional appearance

## Success Criteria

1. Generated URLs are comically long (200-500+ characters)
2. URLs look maximally untrustworthy
3. Verification page maintains professional design
4. Params vary significantly between requests
5. Zero changes to original shortener functionality
6. Zero infrastructure/DNS changes required

## Future Enhancements (Out of Scope)

- Custom param themes (user-selected style)
- Param template presets
- QR code generation for evil URLs
- Analytics dashboard showing most-clicked evil links

## Non-Goals

- Separate deployment/repository
- Actual malicious functionality
- Domain/DNS configuration changes
- Modifications to original shortener behavior
