import Link from "next/link";
import { headers } from "next/headers";
import { Home, KeyRound, LogOut, Wallet } from "lucide-react";
import { logout } from "@/app/actions";
import { databaseMode } from "@/lib/db";
import { getSession } from "@/lib/session";
import { authRequired } from "@/lib/users";

export async function Shell({ children }: { children: React.ReactNode }) {
  const mode = databaseMode();
  let actor: Awaited<ReturnType<typeof getSession>> = null;
  let required = false;
  if (mode !== "unconfigured") {
    try {
      const [needed, session] = await Promise.all([authRequired(), getSession()]);
      required = needed;
      actor = session;
    } catch {
      actor = null;
    }
  }
  const role = actor?.role ?? (required ? null : "admin");
  const path = (await headers()).get("x-pathname") ?? "";
  const showLogins = path !== "/login" && role === "admin";

  return (
    <div className="flex min-h-dvh flex-col pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-40 focus:rounded-full focus:bg-card focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-line/70 bg-paper/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2 sm:gap-3 sm:px-4 sm:py-2.5">
          <Link href="/" className="flex min-h-9 min-w-0 items-center gap-2 sm:min-h-10 sm:gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-green text-white shadow-[0_8px_18px_-10px_rgba(14,107,79,0.9)] sm:h-9 sm:w-9 sm:rounded-xl">
              <Wallet size={16} strokeWidth={2.2} aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block font-serif text-base leading-none tracking-tight sm:text-lg">
                Finance
              </span>
              <span className="mt-0.5 block text-[9px] font-semibold uppercase tracking-[0.16em] text-copper sm:text-[10px]">
                Management
              </span>
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
            {path !== "/" && path !== "/login" && (
              <Link
                href="/"
                aria-label="Home"
                className="inline-flex min-h-9 min-w-9 touch-manipulation items-center justify-center rounded-full text-green hover:bg-green/10 sm:min-h-10 sm:min-w-10"
              >
                <Home size={17} strokeWidth={2.1} />
              </Link>
            )}
            {showLogins && (
              <Link
                href="/logins"
                aria-label="Logins"
                className="hidden min-h-10 min-w-10 touch-manipulation items-center justify-center rounded-full text-green hover:bg-green/10 sm:inline-flex"
              >
                <KeyRound size={18} strokeWidth={2.1} />
              </Link>
            )}
            {actor && (
              <form action={logout}>
                <button
                  aria-label="Logout"
                  className="inline-flex min-h-9 min-w-9 touch-manipulation items-center justify-center rounded-full text-muted hover:bg-line/50 hover:text-ink sm:min-h-10 sm:min-w-10"
                >
                  <LogOut size={17} strokeWidth={2.1} />
                </button>
              </form>
            )}
          </div>
        </div>
      </header>
      {mode === "local" && (
        <div className="border-b border-line bg-copper-soft">
          <p className="mx-auto max-w-6xl px-3 py-1.5 text-[11px] text-ink sm:px-4 sm:py-2 sm:text-sm">
            Saving on this computer. To use Neon, add DATABASE_URL to .env.local
            and restart.
          </p>
        </div>
      )}
      <main
        id="content"
        className="mx-auto w-full min-w-0 max-w-6xl flex-1 overflow-x-clip px-3 py-3 pb-[max(1rem,env(safe-area-inset-bottom))] text-[13px] leading-snug sm:px-4 sm:py-6 sm:text-sm sm:leading-normal"
      >
        {children}
      </main>
    </div>
  );
}
