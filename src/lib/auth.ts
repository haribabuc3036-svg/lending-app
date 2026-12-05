import { createHmac, timingSafeEqual } from "node:crypto";

export const AUTH_COOKIE = "ledger_auth";

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 30,
};

export type AccountRole = "admin" | "viewer";

export type SessionClaims = {
  sub: string;
  username: string;
  role: AccountRole;
  exp: number;
  /** 2 means borrowerId was stored in the cookie and does not need a database lookup. */
  v?: number;
  borrowerId?: string | null;
};

export function adminUsername() {
  const raw = process.env.ADMIN_USERNAME?.trim().toLowerCase() || "admin";
  return /^[a-z][a-z0-9._-]{2,31}$/.test(raw) ? raw : "admin";
}

export function passwordsMatch(input: string, expected: string) {
  const left = createHmac("sha256", "lending-ledger-password").update(input).digest();
  const right = createHmac("sha256", "lending-ledger-password")
    .update(expected)
    .digest();
  return timingSafeEqual(left, right);
}

function signaturesMatch(input: string, expected: string) {
  const left = Buffer.from(input);
  const right = Buffer.from(expected);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function signSession(claims: SessionClaims, secret: string) {
  const body = Buffer.from(JSON.stringify(claims)).toString("base64url");
  const sig = createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function readSession(token: string, secret: string): SessionClaims | null {
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = createHmac("sha256", secret).update(body).digest("base64url");
  if (!signaturesMatch(sig, expected)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SessionClaims;
    if (parsed.exp < Date.now()) return null;
    if (parsed.role !== "admin" && parsed.role !== "viewer") return null;
    if (!parsed.sub || !parsed.username) return null;
    return parsed;
  } catch {
    return null;
  }
}
