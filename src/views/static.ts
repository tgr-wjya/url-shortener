export const DOCS_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="dark" />
  <title>api docs | s.tegarwk.dev</title>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <style>
    body { margin: 0; background: #111214; }
  </style>
</head>
<body>
  <script id="api-reference" data-url="/openapi.json" data-configuration='{"theme":"kepler","darkMode":true}'></script>
  <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>
</body>
</html>`;

export const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32">
  <rect width="32" height="32" rx="6" fill="#111214" />
  <rect x="0.75" y="0.75" width="30.5" height="30.5" rx="5.25" fill="none" stroke="#26292e" stroke-width="1.5" />
  <path d="M11 19l10-6M13 11h6v6" fill="none" stroke="#8cb4ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
</svg>`;

export const ROBOTS_TXT = `User-agent: *
Allow: /
Disallow: /api/
`;
