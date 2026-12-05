import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  AUTH_COOKIE,
  adminUsername,
  readSession,
  sessionCookieOptions,
  signSession,
  type AccountRole,
} from "@/lib/auth";
import { authRequired, findUserById, getAuthSecret } from "@/lib/users";

export type Actor = {
  id: string;
  username: string;
  role: AccountRole;
  borrowerId: string | null;
};

export const getSession = cache(async (): Promise<Actor | null> => {
  const jar = await cookies();
  const token = jar.get(AUTH_COOKIE)?.value;
  if (!token) return null;
  try {
    const claims = readSession(token, await getAuthSecret());
    if (!claims) return null;
    if (claims.sub === "env-admin") {
      if (!process.env.APP_PASSWORD?.trim() || claims.role !== "admin") return null;
      if (claims.username !== adminUsername()) return null;
      return { id: claims.sub, username: claims.username, role: "admin", borrowerId: null };
    }
    if (claims.v === 2 && (claims.role === "admin" || typeof claims.borrowerId === "string")) {
      return {
        id: claims.sub,
        username: claims.username,
        role: claims.role,
        borrowerId: claims.role === "viewer" ? claims.borrowerId ?? null : null,
      };
    }
    const user = await findUserById(claims.sub);
    if (!user || user.username !== claims.username || user.role !== claims.role) return null;
    return {
      id: user.id,
      username: user.username,
      role: user.role,
      borrowerId: user.borrowerId,
    };
  } catch {
    return null;
  }
});

export const getActor = cache(async (): Promise<Actor> => {
  const session = await getSession();
  if (session) return session;
  if (!(await authRequired())) {
    return { id: "local-admin", username: adminUsername(), role: "admin", borrowerId: null };
  }
  redirect("/login");
});

export async function setSessionCookie(actor: {
  id: string;
  username: string;
  role: AccountRole;
  borrowerId?: string | null;
}) {
  const token = signSession(
    {
      sub: actor.id,
      username: actor.username,
      role: actor.role,
      borrowerId: actor.borrowerId ?? null,
      v: 2,
      exp: Date.now() + sessionCookieOptions.maxAge * 1000,
    },
    await getAuthSecret(),
  );
  const jar = await cookies();
  jar.set(AUTH_COOKIE, token, sessionCookieOptions);
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.set(AUTH_COOKIE, "", { ...sessionCookieOptions, maxAge: 0 });
}
