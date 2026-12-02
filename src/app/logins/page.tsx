import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ChevronRight, KeyRound, ShieldCheck, UserRound } from "lucide-react";
import { saveAdminLogin } from "@/app/actions";
import { CredentialForm } from "@/components/credential-form";
import { IconWell, Initials, SectionTitle } from "@/components/icons";
import { NeonSetup } from "@/components/neon-setup";
import { Notice } from "@/components/notice";
import { databaseMode } from "@/lib/db";
import { firstQuery } from "@/lib/format";
import { getActor } from "@/lib/session";
import { hasDbAdmin, listBorrowerLogins } from "@/lib/users";

export const dynamic = "force-dynamic";

export default async function LoginsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (databaseMode() === "unconfigured") return <NeonSetup />;

  const actor = await getActor();
  if (actor.role !== "admin") redirect("/?error=readonly");

  const params = await searchParams;
  const envPassword = Boolean(process.env.APP_PASSWORD?.trim());
  const adminReady = envPassword || (await hasDbAdmin());
  const people = adminReady ? await listBorrowerLogins() : [];

  return (
    <div className="mx-auto min-w-0 max-w-lg space-y-5">
      <Link
        href="/"
        className="inline-flex min-h-10 items-center gap-1.5 text-[11px] font-semibold sm:text-xs text-green"
      >
        <ArrowLeft size={16} strokeWidth={2.2} aria-hidden />
        Home
      </Link>
      <div className="flex items-center gap-3">
        <IconWell icon={KeyRound} tone="soft" size="lg" />
        <h1 className="font-serif text-xl tracking-tight sm:text-2xl">Logins</h1>
      </div>
      <Notice notice={firstQuery(params.notice)} error={firstQuery(params.error)} />

      {!adminReady ? (
        <section className="rounded-2xl border border-line bg-card p-4 shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)] sm:p-5">
          <h2 className="flex items-center gap-2 font-serif text-sm tracking-tight sm:text-base">
            <ShieldCheck size={18} className="text-green" aria-hidden />
            Your admin login
          </h2>
          <CredentialForm action={saveAdminLogin} submitLabel="Save my login" />
        </section>
      ) : (
        <section>
          <SectionTitle icon={UserRound}>People</SectionTitle>
          {people.length === 0 ? (
            <p className="mt-2 text-[11px] text-muted sm:text-xs">Add a person on the overview first.</p>
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)]">
              {people.map((person) => (
                <li key={person.id}>
                  <Link
                    href={`/people/${person.id}#login`}
                    className="flex min-h-9 items-center gap-2.5 px-2.5 py-2 text-[11px] active:bg-paper/70 sm:min-h-10 sm:text-xs"
                  >
                    <Initials name={person.name} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{person.name}</span>
                      <span className="text-xs text-muted">
                        {person.username ? person.username : "No login yet"}
                      </span>
                    </span>
                    <ChevronRight size={16} className="shrink-0 text-line" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
