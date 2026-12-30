[![CI](https://github.com/tgr-wjya/url-shortener/actions/workflows/ci.yml/badge.svg)](https://github.com/tgr-wjya/url-shortener/actions/workflows/ci.yml)

# s.tegarwk.dev

hardened edge url shortener, anti-phishing verification interstitial, privacy-safe analytics, and chaotic evil lengthener built with hono, cloudflare workers, and d1.

live app: [https://s.tegarwk.dev/](https://s.tegarwk.dev/) · api docs: [https://s.tegarwk.dev/docs](https://s.tegarwk.dev/docs)

## architecture

```mermaid
flowchart LR
    REQ["Client Request"] --> RL["Workers Rate Limiter (CF-Connecting-IP)"]
    RL --> HONO["Hono OpenAPI Router (Cloudflare Workers)"]
    HONO --> UI["SSR Home, Validator Playground & Scalar /docs"]
    HONO --> AUTH["SHA-256 timingSafeEqual X-API-Key"]
    AUTH --> VAL["URL / SSRF / Punycode Validator"]
    VAL --> D1["Cloudflare D1 (SQLite)"]
    HONO --> REDIR["302 Direct or Zero-JS Interstitial"]
    REDIR -. "waitUntil()" .-> D1
```

## key engineering decisions

- **zero open-redirector abuse:** link creation and management require `X-API-Key` verified via SHA-256 + `crypto.subtle.timingSafeEqual` (no length timing leak). public visitors can test curated demo links and a read-only validator/evil-url preview without writing to d1.
- **zero-js interstitial (stored-xss immune):** verification pages render parsed `scheme`, `host`, and `path` via server-escaped html with `Content-Security-Policy: default-src 'none'` and explicit proceed/cancel links (no forced auto-redirect, no untrusted `<script>` interpolation).
- **ssrf & abuse filtering:** blocks non-http(s) schemes, embedded credentials, localhost/private/link-local/cgnat ipv4 & ipv6 (including hex/decimal ip forms), self-redirect loops (`s.tegarwk.dev`), reserved slugs, and high-abuse tlds; flags punycode (`xn--`) homographs on the interstitial.
- **atomic edge storage & privacy-safe analytics:** slug creation relies on sqlite `PRIMARY KEY` uniqueness instead of racy `exists -> set` checks. redirects record atomic `clicks = clicks + 1` and coarse click events (`country`, `referer_host`, `device_class` — zero raw ip pii) inside `ctx.waitUntil(...)` so redirects stay fast.
- **evil lengthener mode:** appends 45-80 cryptographically randomized corporate/sketchy query parameters (`/evil/<code>?...`) and always enforces the verification interstitial.

## endpoints

| method | path | auth | description |
| --- | --- | --- | --- |
| `GET` | `/` | public | live demo links, validator & evil preview playground, owner drawer |
| `GET` | `/docs` | public | interactive scalar openapi 3.1 documentation |
| `GET` | `/openapi.json` | public | generated openapi 3.1 schema |
| `GET` | `/health` | public | worker + d1 readiness check |
| `GET` | `/api/demo` | public (rate-limited) | curated demo links and live click counts |
| `POST` | `/api/validate` | public (rate-limited) | validate url against ssrf/abuse rules + evil preview |
| `POST` | `/api/links` | `X-API-Key` | create a `short` or `evil` link |
| `GET` | `/api/links` | `X-API-Key` | list links with pagination and mode filter |
| `GET` | `/api/links/:code` | `X-API-Key` | inspect link metadata |
| `PATCH` | `/api/links/:code` | `X-API-Key` | toggle disabled, redirect mode, or expiry |
| `DELETE` | `/api/links/:code` | `X-API-Key` | delete link and cascade click events |
| `GET` | `/api/links/:code/stats` | `X-API-Key` | total clicks, top countries/referers, devices, 7-day trend |
| `GET` | `/:code` | public (rate-limited) | direct `302` or anti-phishing interstitial |
| `GET` | `/evil/:code` | public (rate-limited) | evil lengthener interstitial |

## local development

```sh
cp .dev.vars.example .dev.vars
bun install
bun run db:migrate:local
bun run dev
```

verify typecheck, lint, tests, and bundle:

```sh
bun run typecheck
bun run lint
bun run test
WRANGLER_HIDE_BANNER=true bunx wrangler deploy --dry-run
```

## deploying to cloudflare workers

1. create the d1 database and put its `database_id` into `wrangler.jsonc`:
   ```sh
   bunx wrangler d1 create url-shortener-db
   ```
2. apply migrations to remote d1:
   ```sh
   bun run db:migrate:remote
   ```
3. set the `API_KEY` worker secret:
   ```sh
   bunx wrangler secret put API_KEY
   ```
4. deploy via workers builds (`bun run deploy` / `npx wrangler deploy`) and bind custom domain `s.tegarwk.dev`.

---
made with ◉‿◉
