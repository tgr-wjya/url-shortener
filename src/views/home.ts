import { buildEvilUrl } from "../services/evilParams";
import type { LinkRecord } from "../services/linksRepo";
import { escapeHtml, renderShell } from "./html";

export function renderHomePage(demoLinks: LinkRecord[], origin: string): string {
  const demoItems = demoLinks
    .map((link) => {
      const href =
        link.mode === "evil"
          ? buildEvilUrl(origin, link.code, 18)
          : `${origin.replace(/\/$/, "")}/${encodeURIComponent(link.code)}`;
      const displayPath = link.mode === "evil" ? `/evil/${link.code}?...` : `/${link.code}`;
      const badgeClass = link.mode === "evil" ? "badge badge-evil" : "badge";

      return `<li>
        <div class="row-top">
          <div>
            <a href="${escapeHtml(href)}" class="text-link mono">${escapeHtml(displayPath)}</a>
            <span class="${badgeClass}" style="margin-left:0.5rem;">${escapeHtml(link.mode)}</span>
            <span class="badge" style="margin-left:0.3rem;">${escapeHtml(link.redirectMode)}</span>
          </div>
          <span class="dim mono tabular" style="font-size:0.8125rem;">${link.clicks} clicks</span>
        </div>
        <p class="muted mono" style="font-size:0.8125rem;margin-top:0.35rem;">
          ${escapeHtml(link.destination)}
        </p>
      </li>`;
    })
    .join("");

  const body = `
    <section>
      <h1 id="main-content" tabindex="-1">s.tegarwk.dev</h1>
      <p style="margin-top:0.75rem;">
        edge url shortener, anti-phishing interstitial, and chaotic evil lengthener running on cloudflare workers, hono, and d1.
      </p>
      <p class="muted" style="margin-top:0.5rem;font-size:0.9375rem;">
        link creation is owner-only (<span class="mono">X-API-Key</span>) so this domain can never be abused as an open redirector. try the live demo links or test the url security validator below.
      </p>
    </section>

    <section>
      <h2>live demo links</h2>
      ${
        demoLinks.length > 0
          ? `<ul role="list" class="ledger">${demoItems}</ul>`
          : `<p class="muted">no demo links seeded yet.</p>`
      }
    </section>

    <section>
      <h2>validator &amp; evil lengthener playground</h2>
      <div class="panel">
        <form id="validate-form">
          <label for="playground-url">test any url against ssrf, private ip, punycode, and tld checks (read-only, nothing saved)</label>
          <input id="playground-url" name="url" type="text" placeholder="https://example.com/docs" autocomplete="off" required />
          <div class="pill-row">
            <button type="button" class="pill" data-preset="https://edutransit.tegarwk.dev/">valid https</button>
            <button type="button" class="pill" data-preset="http://169.254.169.254/latest/meta-data/">aws metadata ssrf</button>
            <button type="button" class="pill" data-preset="http://0x7f000001/admin">hex loopback</button>
            <button type="button" class="pill" data-preset="https://xn--pple-43d.com/login">punycode idn</button>
            <button type="button" class="pill" data-preset="https://s.tegarwk.dev/loop">self-loop</button>
          </div>
          <div class="actions">
            <button type="submit" class="primary">inspect &amp; preview evil url</button>
          </div>
        </form>
        <div id="validate-result" class="result-box" hidden aria-live="polite"></div>
      </div>
    </section>

    <section>
      <h2>owner console</h2>
      <div class="panel">
        <details id="owner-details">
          <summary>manage links with api key (stored in sessionStorage only)</summary>
          <form id="owner-form" style="margin-top:1rem;">
            <label for="owner-key">x-api-key</label>
            <input id="owner-key" type="password" placeholder="paste your api key" autocomplete="off" />

            <div style="margin-top:0.75rem;">
              <label for="create-url">destination url</label>
              <input id="create-url" type="url" placeholder="https://github.com/tgr-wjya/timers" autocomplete="off" required />
            </div>

            <div class="field-grid">
              <div>
                <label for="create-mode">mode</label>
                <select id="create-mode">
                  <option value="short">short</option>
                  <option value="evil">evil lengthener</option>
                </select>
              </div>
              <div>
                <label for="create-redirect">redirect behavior</label>
                <select id="create-redirect">
                  <option value="interstitial">interstitial (verify)</option>
                  <option value="direct">direct (302)</option>
                </select>
              </div>
              <div>
                <label for="create-slug">custom slug (optional)</label>
                <input id="create-slug" type="text" placeholder="my-slug" autocomplete="off" />
              </div>
            </div>

            <div class="actions">
              <button type="submit" class="primary">create link</button>
              <button type="button" id="load-links-btn">load links</button>
            </div>
          </form>
          <div id="owner-output" class="result-box" hidden aria-live="polite"></div>
        </details>
      </div>
    </section>
  `;

  return renderShell({
    title: "s.tegarwk.dev — edge url shortener & evil lengthener",
    description:
      "hardened cloudflare workers + hono + d1 url shortener with anti-phishing interstitials, privacy-safe analytics, and evil lengthener mode.",
    body,
    scriptSrc: "/assets/app.js",
  });
}

export const CLIENT_APP_JS = `(() => {
  const validateForm = document.getElementById('validate-form');
  const urlInput = document.getElementById('playground-url');
  const validateResult = document.getElementById('validate-result');

  function esc(str) {
    return String(str)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  document.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (urlInput) {
        urlInput.value = btn.getAttribute('data-preset') || '';
        validateForm?.requestSubmit();
      }
    });
  });

  validateForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!urlInput || !validateResult) return;
    validateResult.hidden = false;
    validateResult.innerHTML = '<span class="muted">checking...</span>';
    try {
      const res = await fetch('/api/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: urlInput.value.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        validateResult.innerHTML = '<span class="badge badge-danger">blocked</span> ' + esc(data.error || 'invalid url');
        return;
      }
      const warns = (data.warnings || []).map((w) => '<div style="margin-top:0.4rem;color:var(--warn);">warning: ' + esc(w) + '</div>').join('');
      validateResult.innerHTML =
        '<div><span class="badge badge-ok">valid</span> <span class="mono">' + esc(data.normalizedUrl) + '</span></div>' +
        warns +
        '<div style="margin-top:0.75rem;"><div class="dim" style="font-size:0.75rem;">evil lengthener preview (not saved):</div>' +
        '<div class="mono" style="font-size:0.75rem;margin-top:0.25rem;color:var(--text-muted);">' + esc(data.evilPreviewUrl) + '</div></div>';
    } catch {
      validateResult.innerHTML = '<span class="badge badge-danger">error</span> request failed';
    }
  });

  const ownerForm = document.getElementById('owner-form');
  const keyInput = document.getElementById('owner-key');
  const ownerOut = document.getElementById('owner-output');
  const loadBtn = document.getElementById('load-links-btn');

  if (keyInput && sessionStorage.getItem('s_api_key')) {
    keyInput.value = sessionStorage.getItem('s_api_key') || '';
  }

  function getKey() {
    const val = keyInput?.value.trim() || '';
    if (val) sessionStorage.setItem('s_api_key', val);
    return val;
  }

  ownerForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!ownerOut) return;
    const key = getKey();
    if (!key) {
      ownerOut.hidden = false;
      ownerOut.innerHTML = '<span class="badge badge-danger">auth</span> enter x-api-key first';
      return;
    }
    const payload = {
      url: document.getElementById('create-url')?.value.trim(),
      mode: document.getElementById('create-mode')?.value || 'short',
      redirectMode: document.getElementById('create-redirect')?.value || 'interstitial',
    };
    const slug = document.getElementById('create-slug')?.value.trim();
    if (slug) payload.customSlug = slug;

    ownerOut.hidden = false;
    ownerOut.innerHTML = '<span class="muted">creating...</span>';
    const res = await fetch('/api/links', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-Key': key },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      ownerOut.innerHTML = '<span class="badge badge-danger">error ' + res.status + '</span> ' + esc(data.error || 'failed');
      return;
    }
    const outUrl = data.evilUrl || data.shortUrl;
    ownerOut.innerHTML =
      '<div><span class="badge badge-ok">created</span> <a class="text-link mono" href="' + esc(outUrl) + '">' + esc(outUrl) + '</a></div>';
  });

  loadBtn?.addEventListener('click', async () => {
    if (!ownerOut) return;
    const key = getKey();
    if (!key) {
      ownerOut.hidden = false;
      ownerOut.innerHTML = '<span class="badge badge-danger">auth</span> enter x-api-key first';
      return;
    }
    ownerOut.hidden = false;
    ownerOut.innerHTML = '<span class="muted">loading...</span>';
    const res = await fetch('/api/links?limit=25', { headers: { 'X-API-Key': key } });
    const data = await res.json();
    if (!res.ok) {
      ownerOut.innerHTML = '<span class="badge badge-danger">error ' + res.status + '</span> ' + esc(data.error || 'failed');
      return;
    }
    const rows = (data.items || []).map((item) =>
      '<div style="padding:0.4rem 0;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;gap:0.5rem;">' +
      '<span class="mono">' + esc(item.mode === 'evil' ? '/evil/' + item.code : '/' + item.code) + ' -> ' + esc(item.destination) + '</span>' +
      '<span class="dim mono tabular">' + esc(item.clicks) + ' clicks' + (item.disabled ? ' (disabled)' : '') + '</span></div>'
    ).join('');
    ownerOut.innerHTML = rows || '<span class="muted">no links found</span>';
  });
})();
`;
