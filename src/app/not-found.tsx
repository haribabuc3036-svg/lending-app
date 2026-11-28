import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-lg py-16">
      <h1 className="font-serif text-4xl tracking-tight">
        That page is not on the ledger
      </h1>
      <Link href="/" className="mt-4 inline-block text-sm font-semibold text-green">
        Back to overview
      </Link>
    </section>
  );
}
