CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT INTO settings (key, value) VALUES
  ('satin_name', 'Satin'),
  ('satin_note', 'Elegant designs with a soft, liquid sheen, and a more accessible way into FELINA.'),
  ('silk_name', 'Natural Silk'),
  ('silk_note', 'Crafted from natural silk for the woman who wants the real thing, every morning.')
ON CONFLICT(key) DO NOTHING;
