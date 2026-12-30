import type { LinkRecord } from "../services/linksRepo";
import { validateUrl } from "../services/validator";
import { escapeHtml, renderShell } from "./html";

export function renderInterstitialPage(link: LinkRecord, publicHost: string): string {
  const check = validateUrl(link.destination, publicHost);
  if (!check.valid || !check.normalizedUrl || !check.parsed) {
    return renderShell({
      title: "blocked destination | s.tegarwk.dev",
      description: "this link destination failed safety validation.",
      body: `
        <h1 id="main-content" tabindex="-1">destination blocked</h1>
        <p class="muted" style="margin-top:0.75rem;">
          this link failed runtime url validation and cannot be opened.
        </p>
        <div class="actions">
          <a href="/" class="btn">back to s.tegarwk.dev</a>
        </div>
      `,
    });
  }

  const safeHref = escapeHtml(check.normalizedUrl);
  const { protocol, hostname, pathname, search } = check.parsed;
  const fullPath = `${pathname}${search}`;
  const isEvil = link.mode === "evil";

  const warningsHtml =
    check.warnings.length > 0
      ? `<div class="warn-box" role="note">
          <strong>safety notice:</strong>
          <ul style="margin:0.4rem 0 0 1.2rem;padding:0;">
            ${check.warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join("")}
          </ul>
        </div>`
      : "";

  const evilNoteHtml = isEvil
    ? `<div class="warn-box" role="note">
        <strong>evil lengthener mode:</strong> the absurd query parameters in the link you clicked were decorative noise. inspect the real destination below before proceeding.
      </div>`
    : "";

  const body = `
    <article>
      <div class="row-top">
        <h1 id="main-content" tabindex="-1">verify destination</h1>
        <span class="badge ${isEvil ? "badge-evil" : ""}">${escapeHtml(link.mode)} link</span>
      </div>
      <p class="muted" style="margin-top:0.75rem;">
        review where this link points before leaving <span class="mono">s.tegarwk.dev</span>. no automatic redirect will fire.
      </p>

      ${evilNoteHtml}
      ${warningsHtml}

      <div class="panel" style="margin-top:1.5rem;">
        <dl class="specs">
          <div>
            <dt>scheme</dt>
            <dd class="mono">${escapeHtml(protocol.replace(":", ""))}</dd>
          </div>
          <div>
            <dt>host</dt>
            <dd class="mono"><strong>${escapeHtml(hostname)}</strong></dd>
          </div>
          <div>
            <dt>path</dt>
            <dd class="mono muted">${escapeHtml(fullPath || "/")}</dd>
          </div>
          <div>
            <dt>full url</dt>
            <dd class="mono">${safeHref}</dd>
          </div>
        </dl>

        <div class="actions">
          <a href="${safeHref}" rel="noopener noreferrer" class="btn btn-primary">
            proceed to ${escapeHtml(hostname)}
          </a>
          <a href="/" class="btn">cancel</a>
        </div>
      </div>
    </article>
  `;

  return renderShell({
    title: `verify destination (${hostname}) | s.tegarwk.dev`,
    description: "anti-phishing link verification interstitial on s.tegarwk.dev.",
    body,
  });
}

export function renderNotFoundPage(code: string, reason = "not found"): string {
  return renderShell({
    title: "404 | s.tegarwk.dev",
    description: "link not found or unavailable.",
    body: `
      <h1 id="main-content" tabindex="-1">link unavailable</h1>
      <p class="muted" style="margin-top:0.75rem;">
        <span class="mono">${escapeHtml(code)}</span> is ${escapeHtml(reason)}.
      </p>
      <div class="actions">
        <a href="/" class="btn">back to s.tegarwk.dev</a>
      </div>
    `,
  });
}
