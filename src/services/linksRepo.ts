import { generateCode } from "./codeGen";

export type LinkMode = "short" | "evil";
export type RedirectMode = "interstitial" | "direct";
export type DeviceClass = "desktop" | "mobile" | "bot" | "other";

export interface LinkRecord {
  code: string;
  mode: LinkMode;
  destination: string;
  redirectMode: RedirectMode;
  expiresAt: string | null;
  disabled: boolean;
  isDemo: boolean;
  clicks: number;
  createdAt: string;
  updatedAt: string;
}

interface LinkRow {
  code: string;
  mode: LinkMode;
  destination: string;
  redirect_mode: RedirectMode;
  expires_at: string | null;
  disabled: number;
  is_demo: number;
  clicks: number;
  created_at: string;
  updated_at: string;
}

export interface CreateLinkInput {
  destination: string;
  mode: LinkMode;
  customSlug?: string;
  redirectMode?: RedirectMode;
  expiresInSec?: number;
}

export interface UpdateLinkInput {
  disabled?: boolean;
  redirectMode?: RedirectMode;
  expiresAt?: string | null;
}

export interface LinkStats {
  link: LinkRecord;
  topCountries: Array<{ country: string; count: number }>;
  topReferers: Array<{ refererHost: string; count: number }>;
  deviceBreakdown: Array<{ deviceClass: DeviceClass; count: number }>;
  dailyClicks: Array<{ day: string; count: number }>;
}

export class SlugConflictError extends Error {
  constructor(slug: string) {
    super(`Slug '${slug}' already exists.`);
    this.name = "SlugConflictError";
  }
}

function mapLinkRow(row: LinkRow): LinkRecord {
  return {
    code: row.code,
    mode: row.mode,
    destination: row.destination,
    redirectMode: row.redirect_mode,
    expiresAt: row.expires_at,
    disabled: row.disabled === 1,
    isDemo: row.is_demo === 1,
    clicks: row.clicks,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function isLinkExpired(link: LinkRecord, now = new Date()): boolean {
  if (!link.expiresAt) return false;
  return new Date(link.expiresAt).getTime() <= now.getTime();
}

export function classifyDevice(userAgent: string | undefined): DeviceClass {
  if (!userAgent) return "other";
  const ua = userAgent.toLowerCase();
  if (/bot|crawler|spider|curl|wget|httpie|headless|slurp|facebookexternalhit|slackbot/.test(ua)) {
    return "bot";
  }
  if (/mobile|android|iphone|ipad|ipod|blackberry|iemobile|opera mini/.test(ua)) {
    return "mobile";
  }
  if (/mozilla|chrome|safari|firefox|edg|opera/.test(ua)) {
    return "desktop";
  }
  return "other";
}

export function extractRefererHost(referer: string | undefined): string {
  if (!referer) return "direct";
  try {
    return new URL(referer).hostname.toLowerCase() || "direct";
  } catch {
    return "direct";
  }
}

export async function createLink(db: D1Database, input: CreateLinkInput): Promise<LinkRecord> {
  const now = new Date();
  const nowIso = now.toISOString();
  const expiresAt = input.expiresInSec
    ? new Date(now.getTime() + input.expiresInSec * 1000).toISOString()
    : null;
  // Evil links always enforce confirmation interstitial
  const redirectMode: RedirectMode =
    input.mode === "evil" ? "interstitial" : (input.redirectMode ?? "interstitial");

  const maxAttempts = input.customSlug ? 1 : 5;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const code = input.customSlug ?? generateCode(7);
    try {
      await db
        .prepare(
          `INSERT INTO links (code, mode, destination, redirect_mode, expires_at, disabled, is_demo, clicks, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, 0, 0, 0, ?, ?)`,
        )
        .bind(code, input.mode, input.destination, redirectMode, expiresAt, nowIso, nowIso)
        .run();

      return {
        code,
        mode: input.mode,
        destination: input.destination,
        redirectMode,
        expiresAt,
        disabled: false,
        isDemo: false,
        clicks: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("UNIQUE") || msg.includes("PRIMARY KEY")) {
        if (input.customSlug) {
          throw new SlugConflictError(input.customSlug);
        }
        continue;
      }
      throw err;
    }
  }

  throw new Error("Failed to allocate unique short code after 5 attempts.");
}

export async function getLink(db: D1Database, code: string): Promise<LinkRecord | null> {
  const row = await db
    .prepare(
      `SELECT code, mode, destination, redirect_mode, expires_at, disabled, is_demo, clicks, created_at, updated_at
       FROM links WHERE code = ?`,
    )
    .bind(code)
    .first<LinkRow>();

  return row ? mapLinkRow(row) : null;
}

export async function getLinkForRoute(
  db: D1Database,
  code: string,
  mode: LinkMode,
): Promise<LinkRecord | null> {
  const row = await db
    .prepare(
      `SELECT code, mode, destination, redirect_mode, expires_at, disabled, is_demo, clicks, created_at, updated_at
       FROM links WHERE code = ? AND mode = ?`,
    )
    .bind(code, mode)
    .first<LinkRow>();

  return row ? mapLinkRow(row) : null;
}

export async function listLinks(
  db: D1Database,
  options: { limit: number; offset: number; mode?: LinkMode },
): Promise<{ items: LinkRecord[]; total: number }> {
  const where = options.mode ? "WHERE mode = ?" : "";
  const bindings = options.mode ? [options.mode] : [];

  const countRow = await db
    .prepare(`SELECT COUNT(*) as total FROM links ${where}`)
    .bind(...bindings)
    .first<{ total: number }>();

  const rows = await db
    .prepare(
      `SELECT code, mode, destination, redirect_mode, expires_at, disabled, is_demo, clicks, created_at, updated_at
       FROM links ${where}
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`,
    )
    .bind(...bindings, options.limit, options.offset)
    .all<LinkRow>();

  return {
    items: rows.results.map(mapLinkRow),
    total: countRow?.total ?? 0,
  };
}

export async function listDemoLinks(db: D1Database): Promise<LinkRecord[]> {
  const rows = await db
    .prepare(
      `SELECT code, mode, destination, redirect_mode, expires_at, disabled, is_demo, clicks, created_at, updated_at
       FROM links WHERE is_demo = 1 AND disabled = 0
       ORDER BY mode ASC, code ASC`,
    )
    .all<LinkRow>();

  return rows.results.map(mapLinkRow);
}

export async function updateLink(
  db: D1Database,
  code: string,
  patch: UpdateLinkInput,
): Promise<LinkRecord | null> {
  const existing = await getLink(db, code);
  if (!existing) return null;

  const nextDisabled = patch.disabled ?? existing.disabled;
  const nextRedirectMode: RedirectMode =
    existing.mode === "evil" ? "interstitial" : (patch.redirectMode ?? existing.redirectMode);
  const nextExpiresAt = patch.expiresAt === undefined ? existing.expiresAt : patch.expiresAt;
  const updatedAt = new Date().toISOString();

  await db
    .prepare(
      `UPDATE links
       SET disabled = ?, redirect_mode = ?, expires_at = ?, updated_at = ?
       WHERE code = ?`,
    )
    .bind(nextDisabled ? 1 : 0, nextRedirectMode, nextExpiresAt, updatedAt, code)
    .run();

  return {
    ...existing,
    disabled: nextDisabled,
    redirectMode: nextRedirectMode,
    expiresAt: nextExpiresAt,
    updatedAt,
  };
}

export async function deleteLink(db: D1Database, code: string): Promise<boolean> {
  const result = await db.prepare("DELETE FROM links WHERE code = ?").bind(code).run();
  return (result.meta.changes ?? 0) > 0;
}

export async function recordClick(
  db: D1Database,
  params: {
    code: string;
    country?: string;
    referer?: string;
    userAgent?: string;
  },
): Promise<void> {
  const clickedAt = new Date().toISOString();
  const country = (params.country ?? "ZZ").slice(0, 8).toUpperCase();
  const refererHost = extractRefererHost(params.referer);
  const deviceClass = classifyDevice(params.userAgent);

  await db.batch([
    db.prepare("UPDATE links SET clicks = clicks + 1 WHERE code = ?").bind(params.code),
    db
      .prepare(
        `INSERT INTO click_events (code, clicked_at, country, referer_host, device_class)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .bind(params.code, clickedAt, country, refererHost, deviceClass),
  ]);
}

export async function getLinkStats(db: D1Database, code: string): Promise<LinkStats | null> {
  const link = await getLink(db, code);
  if (!link) return null;

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const [countries, referers, devices, daily] = await Promise.all([
    db
      .prepare(
        `SELECT country, COUNT(*) as count
         FROM click_events WHERE code = ?
         GROUP BY country ORDER BY count DESC LIMIT 10`,
      )
      .bind(code)
      .all<{ country: string; count: number }>(),
    db
      .prepare(
        `SELECT referer_host as refererHost, COUNT(*) as count
         FROM click_events WHERE code = ?
         GROUP BY referer_host ORDER BY count DESC LIMIT 10`,
      )
      .bind(code)
      .all<{ refererHost: string; count: number }>(),
    db
      .prepare(
        `SELECT device_class as deviceClass, COUNT(*) as count
         FROM click_events WHERE code = ?
         GROUP BY device_class ORDER BY count DESC`,
      )
      .bind(code)
      .all<{ deviceClass: DeviceClass; count: number }>(),
    db
      .prepare(
        `SELECT substr(clicked_at, 1, 10) as day, COUNT(*) as count
         FROM click_events WHERE code = ? AND clicked_at >= ?
         GROUP BY day ORDER BY day ASC`,
      )
      .bind(code, sevenDaysAgo)
      .all<{ day: string; count: number }>(),
  ]);

  return {
    link,
    topCountries: countries.results,
    topReferers: referers.results,
    deviceBreakdown: devices.results,
    dailyClicks: daily.results,
  };
}
