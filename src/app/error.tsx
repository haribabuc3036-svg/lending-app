"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="mx-auto max-w-lg py-16">
      <h1 className="font-serif text-4xl tracking-tight">
        The ledger could not open
      </h1>
      <p className="mt-3 text-sm text-muted">{error.message}</p>
      <button
        className="mt-6 rounded-full bg-green px-4 py-2.5 text-sm font-semibold text-white"
        onClick={() => reset()}
      >
        Try again
      </button>
    </section>
  );
}
