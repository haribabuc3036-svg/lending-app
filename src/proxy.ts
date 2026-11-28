import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, readSession } from "@/lib/auth";
import { authRequired, getAuthSecret } from "@/lib/users";

function continueWithPath(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", request.nextUrl.pathname);
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/login") return continueWithPath(request);

  try {
    if (!(await authRequired())) return continueWithPath(request);
    const token = request.cookies.get(AUTH_COOKIE)?.value;
    if (token && readSession(token, await getAuthSecret())) return continueWithPath(request);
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
