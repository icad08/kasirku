import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { INITIAL_PRODUCTS } from './seedData';

export const DEFAULT_DB_PATH = path.resolve(__dirname, '../data/kasirku.db');

export function resolveDbPath(customPath?: string): string {
  if (customPath) {
    return customPath;
  }
  if (process.env.KASIRKU_DB_PATH) {
    return process.env.KASIRKU_DB_PATH;
  }
  return DEFAULT_DB_PATH;
}

export function createDatabase(dbPath?: string): Database.Database {
  const targetPath = resolveDbPath(dbPath);
  if (targetPath !== ':memory:') {
    const dir = path.dirname(targetPath);
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new Database(targetPath);
  db.pragma('foreign_keys = ON');
  if (targetPath !== ':memory:') {
    db.pragma('journal_mode = WAL');
  }

  initializeSchema(db);
  return db;
}

export function initializeSchema(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL CHECK (category IN ('Kopi', 'Non-Kopi', 'Makanan')),
      price INTEGER NOT NULL CHECK (price >= 0),
      stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
      image_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_no TEXT NOT NULL UNIQUE,
      subtotal_amount INTEGER NOT NULL CHECK (subtotal_amount >= 0),
      tax_amount INTEGER NOT NULL CHECK (tax_amount >= 0),
      total_amount INTEGER NOT NULL CHECK (total_amount >= 0),
      payment_method TEXT NOT NULL CHECK (payment_method IN ('Tunai', 'QRIS')),
      cash_received INTEGER NOT NULL CHECK (cash_received >= 0),
      change_amount INTEGER NOT NULL CHECK (change_amount >= 0),
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS transaction_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      transaction_id INTEGER NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
      product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
      product_name TEXT NOT NULL,
      unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      subtotal INTEGER NOT NULL CHECK (subtotal >= 0)
    );

    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
    CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at);
    CREATE INDEX IF NOT EXISTS idx_transaction_items_tx_id ON transaction_items(transaction_id);
  `);
}

export function seedProducts(
  db: Database.Database,
  options: { reset?: boolean } = {}
): { seeded: boolean; count: number } {
  const { reset = false } = options;

  const runSeed = db.transaction(() => {
    if (reset) {
      db.prepare('DELETE FROM transaction_items').run();
      db.prepare('DELETE FROM transactions').run();
      db.prepare('DELETE FROM products').run();
      db.prepare(
        "DELETE FROM sqlite_sequence WHERE name IN ('products', 'transactions', 'transaction_items')"
      ).run();
    } else {
      const existing = db
        .prepare('SELECT COUNT(*) AS count FROM products')
        .get() as { count: number };
      if (existing.count > 0) {
        return { seeded: false, count: existing.count };
      }
    }

    const insert = db.prepare(`
      INSERT INTO products (name, category, price, stock, image_url)
      VALUES (@name, @category, @price, @stock, @image_url)
    `);

    for (const product of INITIAL_PRODUCTS) {
      insert.run(product);
    }

    return { seeded: true, count: INITIAL_PRODUCTS.length };
  });

  return runSeed();
}
