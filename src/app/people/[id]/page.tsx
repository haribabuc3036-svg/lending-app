import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { createPersonLogin, deletePerson, deletePersonLogin, updatePersonLogin } from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { DbError, NeonSetup } from "@/components/neon-setup";
import { Notice } from "@/components/notice";
import { PersonEditor } from "@/components/person-editor";
import { CredentialForm } from "@/components/credential-form";
import { DuesList } from "@/components/dues-list";
import { MonthTable } from "@/components/month-table";
import { primaryButton } from "@/components/ui";
import { ScrollToHash } from "@/components/scroll-to-hash";
import { databaseMode } from "@/lib/db";
import {
  firstQuery,
  formatINR,
  safeErrorMessage,
} from "@/lib/format";
import { getBorrower, getPersonLedger } from "@/lib/ledger";
import { buildMonthTable, nextBill, upcomingDues } from "@/lib/months";
import { getActor, getSession } from "@/lib/session";
import { adminLoginReady, findViewerByBorrower } from "@/lib/users";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  try {
    await connection();
    const actor = await getSession();
    if (actor?.role === "viewer" && actor.borrowerId !== id) {
      return { title: "Finance Management" };
    }
    const person = await getBorrower(id);
    if (!person) return { title: "Finance Management" };
    return { title: `${person.name} · Finance Management` };
  } catch {
    return { title: "Finance Management" };
  }
}

export default async function PersonPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const actor = await getActor();
  const canEdit = actor.role === "admin";
  if (databaseMode() === "unconfigured") return <NeonSetup />;

  const { id } = await params;
  if (actor.role === "viewer") {
    redirect("/");
  }
  const query = await searchParams;

  let ledger: Awaited<ReturnType<typeof getPersonLedger>>;
  try {
    ledger = await getPersonLedger(id);
  } catch (error) {
    return <DbError message={safeErrorMessage(error)} />;
  }
  if (!ledger) notFound();

  const { borrower, summary, loans, payments, today } = ledger;
  if (!summary) notFound();
  const months = buildMonthTable(loans, payments, today, "loan");
  const bill = nextBill(months.rows);
  const personLogin = canEdit ? await findViewerByBorrower(borrower.id) : null;
  const canCreateLogin = canEdit && (await adminLoginReady());

  return (
      <div>
        <ScrollToHash />
        <Link href="/" className="inline-flex min-h-8 items-center text-xs font-semibold text-green">
          ← Home
        </Link>
        <div className="mt-1">
          <h1 className="break-words font-serif text-xl tracking-tight">
            {borrower.name}
          </h1>
          {borrower.phone && (
            <p className="mt-1 text-muted">{borrower.phone}</p>
          )}
          {borrower.notes && (
            <p className="mt-2 max-w-xl text-sm leading-6">{borrower.notes}</p>
          )}
          {canEdit && (
            <PersonEditor
              id={borrower.id}
              name={borrower.name}
              phone={borrower.phone}
              notes={borrower.notes}
            />
          )}
        </div>

        <div className="mt-6">
          <Notice
            notice={firstQuery(query.notice)}
            error={firstQuery(query.error)}
          />
        </div>

        <section className="mt-3 rounded-2xl bg-green-deep px-3 py-2 text-white">
          <p className="text-xs text-white/70">
            {canEdit ? "Interest each month" : "You have to pay"}
          </p>
          <p className="font-serif text-xl tracking-tight">
            {formatINR(canEdit ? summary.monthlyInterest : (bill?.amount ?? 0))}
          </p>
          {bill && (
            <p className="text-[10px] text-white/75">
              {canEdit ? `Next due ${bill.dueText}` : `Due ${bill.dueText}`}
            </p>
          )}
          {!canEdit && !bill && (
            <p className="mt-3 text-sm leading-6 text-white/75">Nothing is due right now.</p>
          )}
          <dl className="mt-2 grid grid-cols-4 gap-1 border-t border-white/15 pt-2">
            <div>
              <dt className="text-[10px] text-white/70">Still with them</dt>
              <dd className="text-xs font-semibold">{formatINR(summary.outstanding)}</dd>
            </div>
            <div>
              <dt className="text-[10px] text-white/70">Given</dt>
              <dd className="text-xs font-semibold">{formatINR(summary.given)}</dd>
            </div>
            <div>
              <dt className="text-[10px] text-white/70">Returned</dt>
              <dd className="text-xs font-semibold">{formatINR(summary.returned)}</dd>
            </div>
            <div>
              <dt className="text-[10px] text-white/70">Interest received</dt>
              <dd className="text-xs font-semibold">{formatINR(summary.interestCollected)}</dd>
            </div>
          </dl>
        </section>

        <section id="months" className="mt-3">
          <MonthTable
            columns={months.columns}
            rows={months.rows}
            nameLabel="Record"
            canEdit={canEdit}
            showDueDates={false}
            returnTo={`/people/${borrower.id}?notice=payment#months`}
            interestHref={`/interest?person=${borrower.id}`}
          />
          <DuesList
            items={upcomingDues(loans, payments, today)}
            showName={false}
          />
        </section>

        {canEdit && (
          <Link href={`/new?person=${borrower.id}`} className={`${primaryButton} mt-3`}>
            Add new entry
          </Link>
        )}

        {canEdit && (
          <section id="login" className="mt-6 scroll-mt-24 rounded-2xl border border-line bg-card p-3">
            <h2 className="font-serif text-base tracking-tight">Login</h2>
            {canCreateLogin ? (
              personLogin ? (
                <>
                  <CredentialForm
                    key={personLogin.username}
                    action={updatePersonLogin}
                    submitLabel="Save login"
                    hidden={{ id: personLogin.id, borrowerId: borrower.id }}
                    defaultUsername={personLogin.username}
                    passwordRequired={false}
                  />
                  <ConfirmButton
                    action={deletePersonLogin}
                    fields={{ id: personLogin.id }}
                    message={`Remove the login for ${borrower.name}?`}
                    className="mt-3 inline-flex min-h-9 items-center text-xs font-medium text-muted hover:text-danger"
                  >
                    Remove this login
                  </ConfirmButton>
                </>
              ) : (
                <CredentialForm
                  action={createPersonLogin}
                  submitLabel="Create login"
                  hidden={{ borrowerId: borrower.id }}
                />
              )
            ) : (
              <p className="mt-2 text-xs">
                <Link href="/logins" className="font-semibold text-green">
                  Set your admin login
                </Link>{" "}
                before giving {borrower.name} a username and password.
              </p>
            )}
          </section>
        )}

        {canEdit && (
          <ConfirmButton
            action={deletePerson}
            fields={{ id: borrower.id }}
            message={`Delete ${borrower.name} and every record?`}
            className="mt-10 inline-flex min-h-11 items-center text-sm font-medium text-muted hover:text-danger"
          >
            Delete {borrower.name}
          </ConfirmButton>
        )}
      </div>
  );
}
