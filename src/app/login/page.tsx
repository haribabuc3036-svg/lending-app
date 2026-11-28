import { connection } from "next/server";
import { redirect } from "next/navigation";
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
  await connection();
  if (!(await authRequired())) redirect("/");
  if (await getSession()) redirect("/");

  const params = await searchParams;
  const next = safeNextPath(firstQuery(params.next) ?? null);

  return (
    <section className="mx-auto max-w-md py-6 sm:py-10">
      <h1 className="font-serif text-xl tracking-tight">Finance Management</h1>
      <LoginForm next={next} />
    </section>
  );
}
