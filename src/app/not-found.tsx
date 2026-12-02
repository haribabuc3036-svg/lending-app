import Link from "next/link";
import { FileQuestion, Home } from "lucide-react";
import { IconWell } from "@/components/icons";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-lg py-12 text-center">
      <div className="mx-auto inline-flex">
        <IconWell icon={FileQuestion} tone="copper" size="lg" />
      </div>
      <h1 className="mt-4 font-serif text-3xl tracking-tight">
        That page is not on the ledger
      </h1>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-9 items-center justify-center gap-2 rounded-full bg-green px-5 text-[11px] font-semibold sm:text-xs text-white"
      >
        <Home size={16} strokeWidth={2.2} aria-hidden />
        Back to overview
      </Link>
    </section>
  );
}
