-- Production database schema (Neon Postgres)
-- Demo mode in-memory store use karta hai (lib/store.ts);
-- production mein ye tables bana kar store functions ko SQL queries se badlein.

CREATE TABLE users (
  id          SERIAL PRIMARY KEY,
  username    TEXT UNIQUE NOT NULL,
  pass_hash   TEXT NOT NULL,          -- scrypt hash, plain text kabhi nahi
  role        TEXT NOT NULL DEFAULT 'admin',
  created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE menu_items (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT DEFAULT '',
  price       INTEGER NOT NULL CHECK (price > 0),   -- rupees, integer
  category    TEXT NOT NULL,
  gradient    TEXT,
  tag         TEXT,
  available   BOOLEAN DEFAULT true,
  created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE orders (
  id          TEXT PRIMARY KEY,
  number      SERIAL UNIQUE,
  table_no    TEXT NOT NULL,
  customer    TEXT DEFAULT 'Guest',
  note        TEXT,
  total       INTEGER NOT NULL CHECK (total >= 0),
  status      TEXT NOT NULL DEFAULT 'received'
              CHECK (status IN ('received','preparing','ready','served')),
  created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE order_items (
  id          SERIAL PRIMARY KEY,
  order_id    TEXT REFERENCES orders(id) ON DELETE CASCADE,
  menu_id     TEXT,
  name        TEXT NOT NULL,      -- naam/price snapshot: menu badle to purana order na badle
  price       INTEGER NOT NULL,
  qty         INTEGER NOT NULL CHECK (qty > 0)
);

CREATE INDEX idx_orders_created ON orders(created_at DESC);
CREATE INDEX idx_orders_status  ON orders(status);
CREATE INDEX idx_items_order    ON order_items(order_id);
