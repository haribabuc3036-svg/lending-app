import { connection } from "next/server";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { adminUsername } from "@/lib/auth";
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
  await connection();
  if (!(await authRequired())) redirect("/");
  if (await getSession()) redirect("/");

  const params = await searchParams;
  const next = safeNextPath(firstQuery(params.next) ?? null);

  return (
    <section className="mx-auto max-w-md py-6 sm:py-10">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-copper">
        Private
      </p>
      <h1 className="mt-2 break-words font-serif text-4xl tracking-tight">Finance Management</h1>
      <p className="mt-3 text-sm leading-6 text-muted">
        {process.env.APP_PASSWORD
          ? `Sign in as ${adminUsername()} to see every person. A borrower signs in with the username created on their page and sees only their own records.`
          : "Sign in with your admin username to see every person. A borrower signs in with the username created on their page and sees only their own records."}
      </p>
      <LoginForm next={next} />
    </section>
  );
}
