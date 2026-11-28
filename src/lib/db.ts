import fs from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";

type Row = Record<string, unknown>;

export type Database = {
  mode: "neon" | "local";
  query<T extends Row = Row>(text: string, params?: unknown[]): Promise<T[]>;
};

const globalForDb = globalThis as unknown as {
  lendingDb?: Promise<Database>;
  lendingKey?: string;
};

const SCHEMA_VERSION = "3";

const schema = [
  `CREATE TABLE IF NOT EXISTS borrowers (
    id UUID PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS loans (
    id UUID PRIMARY KEY,
    borrower_id UUID NOT NULL REFERENCES borrowers (id) ON DELETE CASCADE,
    principal NUMERIC(14, 2) NOT NULL CHECK (principal > 0),
    monthly_rate NUMERIC(7, 3) NOT NULL CHECK (monthly_rate >= 0 AND monthly_rate <= 100),
    given_on DATE NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY,
    loan_id UUID NOT NULL REFERENCES loans (id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('interest', 'principal')),
    amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
    paid_on DATE NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS loans_borrower_idx ON loans (borrower_id)`,
  `CREATE INDEX IF NOT EXISTS payments_loan_idx ON payments (loan_id)`,
  `CREATE INDEX IF NOT EXISTS payments_paid_on_idx ON payments (paid_on)`,
  `CREATE INDEX IF NOT EXISTS borrowers_name_idx ON borrowers (lower(name))`,
  `CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY,
    username TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('admin', 'viewer')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS users_username_idx ON users (lower(username))`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS borrower_id UUID REFERENCES borrowers (id) ON DELETE CASCADE`,
  `CREATE UNIQUE INDEX IF NOT EXISTS users_borrower_idx ON users (borrower_id)`,
  `CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )`,
];

export function databaseMode(): "neon" | "local" | "unconfigured" {
  if (process.env.DATABASE_URL?.trim()) return "neon";
  if (process.env.VERCEL) return "unconfigured";
  return "local";
}

export function getDb() {
  const key = `${process.env.DATABASE_URL?.trim() || "local"}:${SCHEMA_VERSION}`;
  if (!globalForDb.lendingDb || globalForDb.lendingKey !== key) {
    globalForDb.lendingKey = key;
    globalForDb.lendingDb = openDatabase().catch((error: unknown) => {
      globalForDb.lendingDb = undefined;
      globalForDb.lendingKey = undefined;
      throw error;
    });
  }
  return globalForDb.lendingDb;
}

async function openDatabase(): Promise<Database> {
  const url = process.env.DATABASE_URL?.trim();
  const db = url ? createNeon(url) : await createLocal();
  await ensureSchema(db);
  return db;
}

function createNeon(url: string): Database {
  const sql = neon(url);
  return {
    mode: "neon",
    async query<T extends Row = Row>(text: string, params: unknown[] = []) {
      const result: unknown = await sql.query(text, params);
      if (Array.isArray(result)) return result as T[];
      if (
        result &&
        typeof result === "object" &&
        "rows" in result &&
        Array.isArray(result.rows)
      ) {
        return result.rows as T[];
      }
      return [] as T[];
    },
  };
}

async function createLocal(): Promise<Database> {
  if (process.env.VERCEL) {
    throw new Error(
      "DATABASE_URL is not set. Add your Neon connection string in the Vercel project settings.",
    );
  }

  const { PGlite } = await import("@electric-sql/pglite");
  const dataDir = path.join(process.cwd(), ".data", "pglite");
  fs.mkdirSync(dataDir, { recursive: true });
  const client = new PGlite(dataDir);
  await client.waitReady;

  return {
    mode: "local",
    async query<T extends Row = Row>(text: string, params: unknown[] = []) {
      const result = await client.query<T>(text, params);
      return result.rows;
    },
  };
}

async function ensureSchema(db: Database) {
  for (const statement of schema) {
    await db.query(statement);
  }
}
