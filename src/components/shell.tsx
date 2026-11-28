import Link from "next/link";
import { connection } from "next/server";
import { headers } from "next/headers";
import { logout } from "@/app/actions";
import { databaseMode } from "@/lib/db";
import { getSession } from "@/lib/session";
import { authRequired } from "@/lib/users";

export async function Shell({ children }: { children: React.ReactNode }) {
  await connection();
  const mode = databaseMode();
  let actor: Awaited<ReturnType<typeof getSession>> = null;
  let required = false;
  if (mode !== "unconfigured") {
    try {
      required = await authRequired();
      actor = await getSession();
    } catch {
      actor = null;
    }
  }
  const role = actor?.role ?? (required ? null : "admin");
  const path = (await headers()).get("x-pathname") ?? "";
  const showLogins = path !== "/login" && role === "admin";

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-20 focus:rounded-full focus:bg-card focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-10 border-b border-line bg-paper/90 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-2 py-1.5 sm:px-4">
          <Link href="/" className="flex min-h-9 min-w-0 items-center gap-1">
            <span className="font-serif text-base leading-none tracking-tight">Finance</span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-copper">
              Management
            </span>
          </Link>
          <div className="flex shrink-0 items-center">
            {role === "admin" && (
              <Link
                href="/browse"
                className="inline-flex min-h-9 touch-manipulation items-center px-2 text-xs font-medium text-green"
              >
                More
              </Link>
            )}
            {showLogins && (
              <Link
                href="/logins"
                className="hidden min-h-9 touch-manipulation items-center px-2 text-xs font-medium text-green sm:inline-flex"
              >
                Logins
              </Link>
            )}
            {actor && (
              <form action={logout}>
                <button className="inline-flex min-h-9 touch-manipulation items-center px-2 text-xs font-medium text-muted hover:text-ink">
                  Logout
                </button>
              </form>
            )}
          </div>
        </div>
      </header>
      {mode === "local" && (
        <div className="border-b border-line bg-copper-soft">
          <p className="mx-auto max-w-6xl px-4 py-2 text-sm text-ink">
            Saving on this computer. To use Neon, add DATABASE_URL to .env.local
            and restart.
          </p>
        </div>
      )}
      <main id="content" className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-2 py-3 sm:px-4 sm:py-6">
        {children}
      </main>
    </div>
  );
}
