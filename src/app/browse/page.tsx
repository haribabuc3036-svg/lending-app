import Link from "next/link";
import { Home } from "lucide-react";
import { NeonSetup } from "@/components/neon-setup";
import { databaseMode } from "@/lib/db";
import { getActor } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function BrowsePage() {
  await getActor();
  if (databaseMode() === "unconfigured") return <NeonSetup />;

  return (
    <div>
      <Link
        href="/"
        className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-2xl border border-line bg-card px-4 py-3 text-[11px] font-semibold sm:text-xs text-green shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)]"
      >
        <Home size={18} strokeWidth={2.2} aria-hidden />
        Home
      </Link>
    </div>
  );
}
