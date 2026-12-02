import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cache } from "react";
import { databaseMode, getDb } from "@/lib/db";
import { hashPassword } from "@/lib/passwords";

export type StoredUser = {
  id: string;
  username: string;
  passwordHash: string;
  role: "admin" | "viewer";
  borrowerId: string | null;
};

const globalForSecret = globalThis as { lendingAuthSecret?: string };

const secretFile = () => path.join(process.cwd(), ".data", "auth-secret");
const gateFile = () => path.join(process.cwd(), ".data", "auth-required");

function usesLocalFiles() {
  return !process.env.DATABASE_URL?.trim() && !process.env.VERCEL;
}

export async function getAuthSecret() {
  const fromEnv = process.env.AUTH_SECRET?.trim() || process.env.APP_PASSWORD?.trim();
  if (fromEnv) return fromEnv;
  if (globalForSecret.lendingAuthSecret) return globalForSecret.lendingAuthSecret;

  if (usesLocalFiles()) {
    const file = secretFile();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    if (!fs.existsSync(file)) {
      const created = randomBytes(32).toString("hex");
      try {
        fs.writeFileSync(file, created, { encoding: "utf8", flag: "wx" });
      } catch {
        // Another request created the file first.
      }
    }
    const secret = fs.readFileSync(file, "utf8").trim();
    globalForSecret.lendingAuthSecret = secret;
    return secret;
  }

  const db = await getDb();
  const existing = await db.query<{ value: string }>(
    `SELECT value FROM app_settings WHERE key = 'auth_secret'`,
  );
  if (existing[0]?.value) {
    globalForSecret.lendingAuthSecret = existing[0].value;
    return existing[0].value;
  }

  const created = randomBytes(32).toString("hex");
  await db.query(
    `INSERT INTO app_settings (key, value) VALUES ('auth_secret', $1)
     ON CONFLICT (key) DO NOTHING`,
    [created],
  );
  const stored = await db.query<{ value: string }>(
    `SELECT value FROM app_settings WHERE key = 'auth_secret'`,
  );
  const secret = stored[0]?.value || created;
  globalForSecret.lendingAuthSecret = secret;
  return secret;
}

export const authRequired = cache(async () => {
  if (process.env.APP_PASSWORD?.trim()) return true;
  if (databaseMode() === "unconfigured") return false;
  if (usesLocalFiles()) return fs.existsSync(gateFile());
  return (await countUsers()) > 0;
});

async function syncAuthGate() {
  if (!usesLocalFiles()) return;
  const count = await countUsers();
  const file = gateFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (count > 0) fs.writeFileSync(file, "1", "utf8");
  else if (fs.existsSync(file)) fs.unlinkSync(file);
}

async function countUsers() {
  const db = await getDb();
  const rows = await db.query<{ count: unknown }>(
    `SELECT count(*)::int AS count FROM users`,
  );
  return Number(rows[0]?.count ?? 0);
}

type UserRow = {
  id: string;
  username: string;
  password_hash: string;
  role: string;
  borrower_id: string | null;
};

function mapUser(row: UserRow): StoredUser {
  return {
    id: row.id,
    username: row.username,
    passwordHash: row.password_hash,
    role: row.role === "admin" ? "admin" : "viewer",
    borrowerId: row.borrower_id,
  };
}

const userSelect = `SELECT id, username, password_hash, role, borrower_id FROM users`;

export const findUserById = cache(async (id: string) => {
  const db = await getDb();
  const rows = await db.query<UserRow>(`${userSelect} WHERE id = $1::uuid`, [id]);
  return rows[0] ? mapUser(rows[0]) : null;
});

export async function findUserByUsername(username: string) {
  const db = await getDb();
  const rows = await db.query<UserRow>(
    `${userSelect} WHERE lower(username) = lower($1) LIMIT 1`,
    [username],
  );
  return rows[0] ? mapUser(rows[0]) : null;
}

export async function findViewerByBorrower(borrowerId: string) {
  const db = await getDb();
  const rows = await db.query<UserRow>(
    `${userSelect} WHERE borrower_id = $1::uuid AND role = 'viewer' LIMIT 1`,
    [borrowerId],
  );
  return rows[0] ? mapUser(rows[0]) : null;
}

export const adminLoginReady = cache(async () => {
  if (process.env.APP_PASSWORD?.trim()) return true;
  return hasDbAdmin();
});

export const hasDbAdmin = cache(async () => {
  const db = await getDb();
  const rows = await db.query<{ id: string }>(
    `SELECT id FROM users WHERE role = 'admin' LIMIT 1`,
  );
  return Boolean(rows[0]);
});

export async function listBorrowerLogins() {
  const db = await getDb();
  return db.query<{ id: string; name: string; username: string | null }>(
    `SELECT b.id, b.name, u.username
     FROM borrowers b
     LEFT JOIN users u ON u.borrower_id = b.id AND u.role = 'viewer'
     ORDER BY lower(b.name)`,
  );
}

export async function insertUser(input: {
  username: string;
  password: string;
  role: "admin" | "viewer";
  borrowerId?: string | null;
}) {
  const db = await getDb();
  const id = crypto.randomUUID();
  const passwordHash = await hashPassword(input.password);
  await db.query(
    `INSERT INTO users (id, username, password_hash, role, borrower_id)
     VALUES ($1::uuid, $2, $3, $4, $5::uuid)`,
    [id, input.username, passwordHash, input.role, input.borrowerId ?? null],
  );
  await syncAuthGate();
  return id;
}

export async function saveViewerLogin(input: {
  id: string;
  username: string;
  password: string | null;
}) {
  const db = await getDb();
  if (input.password) {
    const passwordHash = await hashPassword(input.password);
    await db.query(
      `UPDATE users
       SET username = $2, password_hash = $3
       WHERE id = $1::uuid AND role = 'viewer'`,
      [input.id, input.username, passwordHash],
    );
    return;
  }
  await db.query(
    `UPDATE users SET username = $2 WHERE id = $1::uuid AND role = 'viewer'`,
    [input.id, input.username],
  );
}

export async function removeViewer(id: string) {
  const db = await getDb();
  await db.query(`DELETE FROM users WHERE id = $1::uuid AND role = 'viewer'`, [id]);
  await syncAuthGate();
}

export function duplicateLoginKind(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (/users_borrower/i.test(message)) return "person" as const;
  if (/users_username|duplicate key/i.test(message)) return "username" as const;
  return null;
}
