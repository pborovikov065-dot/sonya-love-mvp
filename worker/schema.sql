CREATE TABLE IF NOT EXISTS actions (
  request_id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  day TEXT NOT NULL,
  delta INTEGER NOT NULL,
  product TEXT NOT NULL DEFAULT '',
  letter TEXT NOT NULL DEFAULT '',
  delivery TEXT NOT NULL DEFAULT 'none',
  retry_after INTEGER NOT NULL DEFAULT 0,
  balance_after INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS actions_day ON actions(day, kind);
CREATE INDEX IF NOT EXISTS actions_pending ON actions(delivery, retry_after);
INSERT OR IGNORE INTO actions(request_id, kind, day, delta, balance_after)
VALUES ('initial-balance', 'opening', '', 1038, 1038);

CREATE TABLE IF NOT EXISTS sessions (digest TEXT PRIMARY KEY, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS login_attempts (address TEXT PRIMARY KEY, started INTEGER NOT NULL, attempts INTEGER NOT NULL);

CREATE UNIQUE INDEX IF NOT EXISTS wardrobe_purchase ON actions(product) WHERE kind='wardrobe-buy';
CREATE TABLE IF NOT EXISTS wardrobe_looks (
  character TEXT PRIMARY KEY CHECK (character IN ('petya', 'sonya')),
  outfit TEXT NOT NULL CHECK (json_valid(outfit))
);
