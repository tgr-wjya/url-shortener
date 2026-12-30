-- Core links table: unified short & evil modes with atomic UNIQUE code PK
CREATE TABLE IF NOT EXISTS links (
  code TEXT PRIMARY KEY NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('short', 'evil')),
  destination TEXT NOT NULL,
  redirect_mode TEXT NOT NULL DEFAULT 'interstitial' CHECK (redirect_mode IN ('interstitial', 'direct')),
  expires_at TEXT NULL,
  disabled INTEGER NOT NULL DEFAULT 0 CHECK (disabled IN (0, 1)),
  is_demo INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1)),
  clicks INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_links_mode_created ON links (mode, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_links_is_demo ON links (is_demo) WHERE is_demo = 1;

-- Privacy-safe click analytics (zero raw IP PII stored)
CREATE TABLE IF NOT EXISTS click_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL,
  clicked_at TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'ZZ',
  referer_host TEXT NOT NULL DEFAULT 'direct',
  device_class TEXT NOT NULL DEFAULT 'other' CHECK (device_class IN ('desktop', 'mobile', 'bot', 'other')),
  FOREIGN KEY (code) REFERENCES links (code) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_click_events_code_time ON click_events (code, clicked_at DESC);
