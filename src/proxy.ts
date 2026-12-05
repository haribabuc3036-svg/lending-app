import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, readSession, sessionCookieOptions, signSession } from "@/lib/auth";
import { authRequired, findUserById, getAuthSecret } from "@/lib/users";

function continueWithPath(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", request.nextUrl.pathname);
  return NextResponse.next({ request: { headers: requestHeaders } });
}

function withSession(request: NextRequest, token: string) {
  const response = continueWithPath(request);
  response.cookies.set(AUTH_COOKIE, token, sessionCookieOptions);
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/login") return continueWithPath(request);

  try {
    const token = request.cookies.get(AUTH_COOKIE)?.value;
    const secret = token ? await getAuthSecret() : null;
    const claims = token && secret ? readSession(token, secret) : null;
    if (claims?.v === 2) return continueWithPath(request);
    if (claims && secret && claims.sub === "env-admin") {
      return withSession(
        request,
        signSession(
          {
            sub: claims.sub,
            username: claims.username,
            role: "admin",
            borrowerId: null,
            v: 2,
            exp: claims.exp,
          },
          secret,
        ),
      );
    }
    if (claims && secret) {
      const user = await findUserById(claims.sub);
      if (user && user.username === claims.username && user.role === claims.role) {
        return withSession(
          request,
          signSession(
            {
              sub: user.id,
              username: user.username,
              role: user.role,
              borrowerId: user.borrowerId,
              v: 2,
              exp: claims.exp,
            },
            secret,
          ),
        );
      }
    }
    if (!(await authRequired())) return continueWithPath(request);
  } catch {
    return continueWithPath(request);
  }

  const url = request.nextUrl.clone();
  url.pathname = "/login";
  if (pathname !== "/") url.searchParams.set("next", pathname);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
