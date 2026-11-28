import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { saveAdminLogin } from "@/app/actions";
import { CredentialForm } from "@/components/credential-form";
import { Notice } from "@/components/notice";
import { adminUsername } from "@/lib/auth";
import { databaseMode } from "@/lib/db";
import { firstQuery } from "@/lib/format";
import { getActor } from "@/lib/session";
import { hasDbAdmin, listBorrowerLogins } from "@/lib/users";
import { NeonSetup } from "@/components/neon-setup";

export const dynamic = "force-dynamic";

export default async function LoginsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  if (databaseMode() === "unconfigured") return <NeonSetup />;

  const actor = await getActor();
  if (actor.role !== "admin") redirect("/?error=readonly");

  const params = await searchParams;
  const envPassword = Boolean(process.env.APP_PASSWORD?.trim());
  const adminReady = envPassword || (await hasDbAdmin());
  const people = adminReady ? await listBorrowerLogins() : [];

  return (
    <div className="mx-auto min-w-0 max-w-lg">
      <Link href="/" className="inline-flex min-h-11 items-center text-sm font-semibold text-green">
        ← Overview
      </Link>
      <h1 className="mt-2 font-serif text-4xl tracking-tight">Logins</h1>
      <p className="mt-3 text-sm leading-6 text-muted">
        You are the admin. Open a person to create their login. They see only their own records.
      </p>
      <div className="mt-6">
        <Notice notice={firstQuery(params.notice)} error={firstQuery(params.error)} />
      </div>

      {!adminReady ? (
        <section className="rounded-3xl border border-line bg-card p-4 sm:p-5">
          <h2 className="font-serif text-2xl tracking-tight">Your admin login</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Choose the username and password you will use. After this, the ledger asks for a login.
          </p>
          <CredentialForm action={saveAdminLogin} submitLabel="Save my login" />
        </section>
      ) : (
        <div className="space-y-6">
          <p className="text-sm leading-6 text-muted">
            {envPassword
              ? `You sign in as ${adminUsername()} with the admin password.`
              : `You are signed in as ${actor.username}.`}
          </p>
          <section>
            <h2 className="font-serif text-2xl tracking-tight">People</h2>
            {people.length === 0 ? (
              <p className="mt-3 text-sm text-muted">Add a person on the overview first.</p>
            ) : (
              <ul className="mt-4 divide-y divide-line rounded-3xl border border-line bg-card px-4">
                {people.map((person) => (
                  <li key={person.id}>
                    <Link
                      href={`/people/${person.id}#login`}
                      className="flex min-h-12 flex-col justify-center gap-1 py-3 hover:text-green sm:flex-row sm:items-baseline sm:justify-between"
                    >
                      <span className="min-w-0 break-words font-medium">{person.name}</span>
                      <span className="text-sm text-muted">
                        {person.username ? person.username : "No login yet"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
