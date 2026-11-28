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
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="flex min-h-11 min-w-0 items-center gap-2">
            <span className="font-serif text-[1.7rem] leading-none tracking-tight">
              Finance
            </span>
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-copper">
              Management
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-1">
            {showLogins && (
              <Link
                href="/logins"
                className="inline-flex min-h-11 touch-manipulation items-center px-2 text-sm font-medium text-green"
              >
                Logins
              </Link>
            )}
            {role === "viewer" && (
              <span className="px-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                View only
              </span>
            )}
            {actor && (
              <form action={logout}>
                <button className="inline-flex min-h-11 touch-manipulation items-center px-2 text-sm font-medium text-muted hover:text-ink">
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
      <main id="content" className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-6 sm:py-8">
        {children}
      </main>
      <footer className="border-t border-line pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-6 text-sm leading-6 text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>Dates use India time. Today is filled in, and you can change it.</p>
          <p>
            {mode === "neon"
              ? "Database: Neon"
              : mode === "local"
                ? "Database: this computer"
                : "Database: not connected"}
            {actor
              ? ` · ${actor.username} · ${actor.role === "admin" ? "Admin" : "View only"}`
              : role === "admin"
                ? " · Open Logins to set usernames"
                : ""}
          </p>
        </div>
      </footer>
    </div>
  );
}
