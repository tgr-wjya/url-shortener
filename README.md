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
```bash
git clone <repo-url>
cd url-shortener
```

2. Copy environment variables:
```bash
cp .env.example .env
```

3. Edit `.env` and set your API key:
```bash
API_KEY=your-secure-random-key-here
```

4. Start services with Docker Compose:
```bash
docker-compose up --build
```

5. Server runs at http://localhost:3000

### Testing

Run tests:
```bash
bun test
```

### API Usage

**Create short link:**
```bash
curl -X POST http://localhost:3000/api/shorten \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{"url":"https://example.com"}'
```

Response:
```json
{
  "shortCode": "a7Kx9p",
  "shortUrl": "http://localhost:3000/a7Kx9p",
  "destination": "https://example.com"
}
```

**Create with custom slug:**
```bash
curl -X POST http://localhost:3000/api/shorten \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{"url":"https://example.com","customSlug":"custom"}'
```

**Access short link:**
Open http://localhost:3000/a7Kx9p in browser (shows confirmation page)

**Get stats:**
```bash
curl http://localhost:3000/api/stats/a7Kx9p \
  -H "X-API-Key: your-api-key"
```

## Deployment

### Railway

1. Push code to GitHub
2. Create new Railway project
3. Connect GitHub repo
4. Add Redis addon
5. Set environment variables:
   - `API_KEY`: Your secure API key
   - `REDIS_URL`: Auto-populated by Railway Redis addon
6. Deploy!

### Cloudflare DNS

1. Add A/CNAME record pointing to Railway domain
2. Enable SSL/TLS (Full mode)
3. Enable "Always Use HTTPS" rule

## API Endpoints

### POST /api/shorten
Create shortened URL (requires API key)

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
  "shortUrl": "https://tegarwk.dev/a7Kx9p",
  "destination": "https://example.com"
}
```

### GET /:shortCode
Redirect via confirmation page (public, rate limited)

Returns HTML confirmation page with 3-second auto-redirect.

### GET /api/stats/:shortCode
View link statistics (requires API key)

**Response (200):**
```json
{
  "shortCode": "a7Kx9p",
  "destination": "https://example.com",
  "clicks": 42,
  "createdAt": "2026-05-23T10:30:00Z"
}
```

### GET /health
Health check (public)

**Response (200):**
```json
{
  "status": "ok",
  "redis": "connected",
  "timestamp": "2026-05-23T10:30:00Z"
}
```

## Security Features

- **API Key Authentication**: Protects creation endpoint with constant-time comparison
- **URL Validation**: Blocks localhost, private IPs, suspicious TLDs, XSS payloads
- **Rate Limiting**: 100 requests/hour per IP on public endpoints
- **HTTPS Enforcement**: Via Cloudflare
- **Security Headers**: X-Content-Type-Options, X-Frame-Options, X-XSS-Protection
- **HTML Escaping**: Prevents XSS in confirmation page

## Environment Variables

```bash
# Required
API_KEY=your-secure-random-key-here
REDIS_URL=redis://localhost:6379

# Optional
PORT=3000
NODE_ENV=production
RATE_LIMIT_MAX=100
RATE_LIMIT_WINDOW=3600
```

## License

MIT

---

made with ◉‿◉
