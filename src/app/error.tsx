"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { IconWell } from "@/components/icons";
import { Spinner } from "@/components/spinner";
import { useTransition } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [pending, start] = useTransition();

  return (
    <section className="mx-auto max-w-lg py-12 text-center">
      <div className="mx-auto inline-flex">
        <IconWell icon={AlertTriangle} tone="copper" size="lg" />
      </div>
      <h1 className="mt-4 font-serif text-3xl tracking-tight">
        The ledger could not open
      </h1>
      <p className="mt-3 text-[11px] text-muted sm:text-xs">{error.message}</p>
      <button
        className="mt-6 inline-flex min-h-9 items-center justify-center gap-2 rounded-full bg-green px-5 text-[11px] font-semibold sm:text-xs text-white disabled:opacity-60"
        disabled={pending}
        aria-busy={pending}
        onClick={() => start(() => reset())}
      >
        {pending ? <Spinner size={16} /> : <RotateCcw size={16} strokeWidth={2.2} aria-hidden />}
        Try again
      </button>
    </section>
  );
}
