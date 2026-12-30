-- Curated read-only public demo links pointing strictly to Tegar's verified sites
INSERT OR IGNORE INTO links (code, mode, destination, redirect_mode, expires_at, disabled, is_demo, clicks, created_at, updated_at)
VALUES
  ('home', 'short', 'https://tegarwk.dev/', 'direct', NULL, 0, 1, 0, '2026-12-30T00:00:00.000Z', '2026-12-30T00:00:00.000Z'),
  ('gis', 'short', 'https://edutransit.tegarwk.dev/', 'interstitial', NULL, 0, 1, 0, '2026-12-30T00:00:00.000Z', '2026-12-30T00:00:00.000Z'),
  ('gh', 'short', 'https://github.com/tgr-wjya', 'interstitial', NULL, 0, 1, 0, '2026-12-30T00:00:00.000Z', '2026-12-30T00:00:00.000Z'),
  ('sketchy', 'evil', 'https://tegarwk.dev/', 'interstitial', NULL, 0, 1, 0, '2026-12-30T00:00:00.000Z', '2026-12-30T00:00:00.000Z');
