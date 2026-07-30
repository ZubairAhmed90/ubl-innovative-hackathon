-- HisaabAI UBL — raw SQL schema (no Prisma)

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  latitude REAL,
  longitude REAL,
  area TEXT,
  monthly_spend REAL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS banks (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  initials TEXT NOT NULL,
  color TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS card_products (
  id TEXT PRIMARY KEY,
  bank_id TEXT NOT NULL REFERENCES banks(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  tier TEXT NOT NULL,
  network TEXT NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  icon TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS user_cards (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bank_id TEXT NOT NULL REFERENCES banks(id),
  card_product_id TEXT NOT NULL REFERENCES card_products(id),
  card_number_last4 TEXT NOT NULL,
  card_holder_name TEXT NOT NULL,
  expiry_month INTEGER NOT NULL,
  expiry_year INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(user_id, bank_id, card_product_id, card_number_last4)
);

CREATE TABLE IF NOT EXISTS offers (
  id TEXT PRIMARY KEY,
  merchant_name TEXT NOT NULL,
  category_id TEXT NOT NULL REFERENCES categories(id),
  bank_id TEXT NOT NULL REFERENCES banks(id),
  card_tier TEXT,
  discount_percent REAL NOT NULL,
  min_spend REAL NOT NULL DEFAULT 0,
  sample_amount REAL NOT NULL DEFAULT 1000,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  area TEXT NOT NULL,
  icon TEXT NOT NULL,
  hours_label TEXT NOT NULL,
  valid_until TEXT NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS redemptions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  offer_id TEXT NOT NULL REFERENCES offers(id),
  amount_saved REAL NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_user_cards_user ON user_cards(user_id);
CREATE INDEX IF NOT EXISTS idx_offers_bank ON offers(bank_id);
CREATE INDEX IF NOT EXISTS idx_offers_category ON offers(category_id);
CREATE INDEX IF NOT EXISTS idx_offers_tier ON offers(card_tier);
