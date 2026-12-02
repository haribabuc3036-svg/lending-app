import { redirect } from "next/navigation";
import { Wallet } from "lucide-react";
import { LoginForm } from "@/components/login-form";
import { firstQuery } from "@/lib/format";
import { safeNextPath } from "@/lib/parse";
import { getSession } from "@/lib/session";
import { authRequired } from "@/lib/users";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [required, session] = await Promise.all([authRequired(), getSession()]);
  if (!required) redirect("/");
  if (session) redirect("/");

  const params = await searchParams;
  const next = safeNextPath(firstQuery(params.next) ?? null);

  return (
    <section className="mx-auto max-w-md py-4 sm:py-8">
      <div className="overflow-hidden rounded-2xl border border-line bg-card p-4 shadow-[0_14px_32px_-20px_rgba(30,26,20,0.45)] sm:p-5">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-green text-white shadow-[0_8px_18px_-10px_rgba(14,107,79,0.9)]">
            <Wallet size={17} strokeWidth={2.2} aria-hidden />
          </span>
          <div>
            <h1 className="font-serif text-xl tracking-tight sm:text-2xl">Finance</h1>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-copper">
              Management
            </p>
          </div>
        </div>
        <LoginForm next={next} />
      </div>
    </section>
  );
}
