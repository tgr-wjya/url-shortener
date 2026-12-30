export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export const BASE_CSS = `
:root {
  color-scheme: dark;
  --bg: #111214;
  --surface: #181a1d;
  --border: #26292e;
  --border-hover: #3f4550;
  --text: #eceef2;
  --text-muted: #98a0ad;
  --text-dim: #828b99;
  --accent: #8cb4ff;
  --warn: #e6b450;
  --danger: #f07178;
  --ok: #7fd962;
  --font-sans: 'IBM Plex Sans', system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
  --font-mono: 'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
}
* { box-sizing: border-box; }
html {
  background: var(--bg);
  color: var(--text);
  font-family: var(--font-sans);
  font-size: 1rem;
  line-height: 1.65;
  -webkit-font-smoothing: antialiased;
}
body {
  margin: 0;
  min-block-size: 100svh;
  background: var(--bg);
  color: var(--text);
}
.wrap {
  max-width: 44rem;
  margin: 0 auto;
  min-block-size: 100svh;
  display: flex;
  flex-direction: column;
  padding: 2.5rem 1.5rem;
}
header.site-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  border-bottom: 1px solid var(--border);
  padding-bottom: 1.25rem;
}
.brand {
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--text);
  text-decoration: none;
}
nav ul {
  list-style: none;
  display: flex;
  gap: 1.25rem;
  margin: 0;
  padding: 0;
  font-size: 0.875rem;
  color: var(--text-muted);
}
nav a, .text-link {
  color: inherit;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.22em;
}
nav a { text-decoration: none; }
nav a:hover, .text-link:hover { color: var(--accent); }
.text-link {
  color: var(--text);
  text-decoration: underline;
  text-decoration-color: var(--border-hover);
}
main { flex: 1; padding: 2.75rem 0; }
h1, h2, h3 {
  margin: 0;
  color: var(--text);
  line-height: 1.25;
  letter-spacing: -0.02em;
  text-wrap: balance;
}
h1 { font-size: clamp(1.5rem, 1.2rem + 1vw, 1.875rem); font-weight: 600; }
h2 { font-size: 1.0625rem; font-weight: 600; margin-bottom: 0.85rem; }
p { margin: 0; max-inline-size: 62ch; text-wrap: pretty; }
.muted { color: var(--text-muted); }
.dim { color: var(--text-dim); }
.mono { font-family: var(--font-mono); overflow-wrap: anywhere; }
.tabular { font-variant-numeric: tabular-nums; }
section + section { margin-top: 2.75rem; }
.ledger {
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
}
.ledger > li {
  padding: 1rem 0;
  border-bottom: 1px solid var(--border);
}
.ledger > li:last-child { border-bottom: 0; }
.row-top {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
}
.panel {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 4px;
  padding: 1.125rem;
}
.badge {
  display: inline-block;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  padding: 0.1rem 0.45rem;
  border: 1px solid var(--border-hover);
  border-radius: 3px;
  color: var(--text-muted);
}
.badge-evil { color: var(--warn); border-color: rgba(230, 180, 80, 0.45); }
.badge-ok { color: var(--ok); border-color: rgba(127, 217, 98, 0.45); }
.badge-danger { color: var(--danger); border-color: rgba(240, 113, 120, 0.45); }
label { display: block; font-size: 0.875rem; color: var(--text-muted); margin-bottom: 0.35rem; }
input, select {
  width: 100%;
  background: var(--bg);
  color: var(--text);
  border: 1px solid var(--border-hover);
  border-radius: 4px;
  padding: 0.55rem 0.75rem;
  font-family: var(--font-mono);
  font-size: 0.875rem;
}
.field-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
  gap: 0.75rem;
  margin-top: 0.75rem;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
  margin-top: 1rem;
  align-items: center;
}
button, .btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-block-size: 2.25rem;
  padding: 0.45rem 0.95rem;
  border-radius: 4px;
  font-family: var(--font-sans);
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  text-decoration: none;
  border: 1px solid var(--border-hover);
  background: var(--surface);
  color: var(--text);
}
button.primary, .btn-primary {
  background: var(--text);
  color: var(--bg);
  border-color: var(--text);
}
button:hover, .btn:hover { border-color: var(--accent); color: var(--accent); }
button.primary:hover, .btn-primary:hover { background: var(--accent); border-color: var(--accent); color: var(--bg); }
.pill-row { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.75rem; }
.pill {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  padding: 0.25rem 0.55rem;
  min-block-size: 1.75rem;
  color: var(--text-muted);
}
.result-box {
  margin-top: 1rem;
  padding: 0.875rem;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 4px;
  font-size: 0.875rem;
}
.warn-box {
  border-left: 3px solid var(--warn);
  padding: 0.75rem 1rem;
  background: rgba(230, 180, 80, 0.08);
  color: var(--text);
  font-size: 0.875rem;
  margin-top: 1rem;
}
details summary {
  cursor: pointer;
  font-weight: 500;
  color: var(--text);
  padding: 0.25rem 0;
}
dl.specs {
  margin: 0;
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
}
dl.specs > div {
  display: grid;
  grid-template-columns: minmax(7rem, 10rem) 1fr;
  gap: 0.75rem;
  padding: 0.65rem 0;
  border-bottom: 1px solid var(--border);
  font-size: 0.875rem;
}
dl.specs > div:last-child { border-bottom: 0; }
dl.specs dt { color: var(--text-dim); }
dl.specs dd { margin: 0; color: var(--text); overflow-wrap: anywhere; }
footer.site-footer {
  margin-top: auto;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  border-top: 1px solid var(--border);
  padding-top: 1.25rem;
  font-size: 0.875rem;
  color: var(--text-dim);
}
footer a { color: inherit; text-decoration: none; }
footer a:hover { color: var(--text); }
:where(a, button, input, select, summary, [tabindex]):focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
}
.visually-hidden:where(:not(:focus-within, :active)) {
  position: absolute !important;
  clip-path: inset(50%) !important;
  overflow: hidden !important;
  width: 1px !important;
  height: 1px !important;
  margin: -1px !important;
  padding: 0 !important;
  border: 0 !important;
  white-space: nowrap !important;
}
.skip-link:focus-visible {
  position: fixed;
  top: 1rem;
  left: 1rem;
  z-index: 50;
  padding: 0.5rem 0.875rem;
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--accent);
  border-radius: 4px;
  text-decoration: none;
}
@media (max-width: 540px) {
  dl.specs > div { grid-template-columns: 1fr; gap: 0.2rem; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
`;

export function renderShell(options: {
  title: string;
  description: string;
  body: string;
  scriptSrc?: string;
}): string {
  const scriptTag = options.scriptSrc
    ? `<script src="${escapeHtml(options.scriptSrc)}" defer></script>`
    : "";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="dark" />
  <title>${escapeHtml(options.title)}</title>
  <meta name="description" content="${escapeHtml(options.description)}" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <style>${BASE_CSS}</style>
</head>
<body>
  <a href="#main-content" class="skip-link visually-hidden">skip to content</a>
  <div class="wrap">
    <header class="site-header">
      <a href="/" class="brand">s.tegarwk.dev</a>
      <nav aria-label="Primary">
        <ul>
          <li><a href="/docs">api docs</a></li>
          <li><a href="https://tegarwk.dev" rel="noopener noreferrer">portfolio</a></li>
          <li><a href="https://github.com/tgr-wjya/url-shortener" rel="noopener noreferrer">source</a></li>
        </ul>
      </nav>
    </header>
    <main>
      ${options.body}
    </main>
    <footer class="site-footer">
      <div>
        <a href="https://tegarwk.dev" rel="noopener noreferrer">tegarwk.dev</a>
        &nbsp;&nbsp;
        <a href="https://github.com/tgr-wjya/url-shortener" rel="noopener noreferrer">github</a>
        &nbsp;&nbsp;
        <a href="/docs">openapi</a>
      </div>
      <p>made with ◉‿◉</p>
    </footer>
  </div>
  ${scriptTag}
</body>
</html>`;
}
