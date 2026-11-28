import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { createPersonLogin, deletePerson, deletePersonLogin, updatePersonLogin } from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { GiveMoneyForm } from "@/components/give-money-form";
import { LoanCard } from "@/components/loan-card";
import { DbError, NeonSetup } from "@/components/neon-setup";
import { Notice } from "@/components/notice";
import { PersonEditor } from "@/components/person-editor";
import { CredentialForm } from "@/components/credential-form";
import { MonthTable } from "@/components/month-table";
import { ScrollToHash } from "@/components/scroll-to-hash";
import { databaseMode } from "@/lib/db";
import {
  firstQuery,
  formatINR,
  safeErrorMessage,
} from "@/lib/format";
import { getBorrower, getPersonLedger } from "@/lib/ledger";
import { buildMonthTable, nextBill } from "@/lib/months";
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
  if (actor.role === "viewer" && actor.borrowerId !== id) {
    redirect(actor.borrowerId ? `/people/${actor.borrowerId}` : "/");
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
        <Link href="/" className="inline-flex min-h-11 items-center text-sm font-semibold text-green">
          ← Overview
        </Link>
        <div className="mt-2">
          <h1 className="break-words font-serif text-4xl tracking-tight sm:text-5xl">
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

        {canEdit && (
          <section id="login" className="mt-6 scroll-mt-24 rounded-3xl border border-line bg-card p-4 sm:p-5">
            <h2 className="font-serif text-2xl tracking-tight">Login for {borrower.name}</h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              This login can see only the records for {borrower.name}. You can add it, change it, or remove it.
            </p>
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
                    className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-muted hover:text-danger"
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
              <p className="mt-3 text-sm leading-6">
                <Link href="/logins" className="font-semibold text-green">
                  Set your admin login
                </Link>{" "}
                before giving {borrower.name} a username and password.
              </p>
            )}
          </section>
        )}

        <section className="rounded-3xl bg-green-deep px-4 py-6 text-white sm:px-6 sm:py-7">
          <p className="text-sm text-white/70">
            {canEdit ? `Interest from ${borrower.name} each month` : "You have to pay"}
          </p>
          <p className="mt-2 break-words font-serif text-4xl tracking-tight sm:text-5xl">
            {formatINR(canEdit ? summary.monthlyInterest : (bill?.amount ?? 0))}
          </p>
          {bill && (
            <p className="mt-3 text-sm leading-6 text-white/75">
              {canEdit ? `Next due ${bill.dueText}.` : `Due ${bill.dueText}.`}
            </p>
          )}
          {!canEdit && !bill && (
            <p className="mt-3 text-sm leading-6 text-white/75">Nothing is due right now.</p>
          )}
          <dl className="mt-6 grid grid-cols-1 gap-3 border-t border-white/15 pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex min-w-0 items-baseline justify-between gap-3 sm:block">
              <dt className="text-sm text-white/70">Still with them</dt>
              <dd className="shrink-0 text-right font-serif text-lg sm:mt-1 sm:text-left sm:text-2xl">
                {formatINR(summary.outstanding)}
              </dd>
            </div>
            <div className="flex min-w-0 items-baseline justify-between gap-3 sm:block">
              <dt className="text-sm text-white/70">Given</dt>
              <dd className="shrink-0 text-right font-serif text-lg sm:mt-1 sm:text-left sm:text-2xl">
                {formatINR(summary.given)}
              </dd>
            </div>
            <div className="flex min-w-0 items-baseline justify-between gap-3 sm:block">
              <dt className="text-sm text-white/70">Returned</dt>
              <dd className="shrink-0 text-right font-serif text-lg sm:mt-1 sm:text-left sm:text-2xl">
                {formatINR(summary.returned)}
              </dd>
            </div>
            <div className="flex min-w-0 items-baseline justify-between gap-3 sm:block">
              <dt className="text-sm text-white/70">Interest received</dt>
              <dd className="shrink-0 text-right font-serif text-lg sm:mt-1 sm:text-left sm:text-2xl">
                {formatINR(summary.interestCollected)}
              </dd>
            </div>
          </dl>
        </section>

        <section id="months" className="mt-8 scroll-mt-24">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-serif text-3xl tracking-tight">Each month</h2>
            <nav className="flex flex-wrap gap-x-4 text-sm font-semibold">
              <Link href="/#months" className="inline-flex min-h-11 items-center text-green">
                All people
              </Link>
              <a href="#records" className="inline-flex min-h-11 items-center text-green">
                Records
              </a>
            </nav>
          </div>
          <div className="mt-4">
            <MonthTable
              columns={months.columns}
              rows={months.rows}
              nameLabel="Record"
              canEdit={canEdit}
              returnTo={`/people/${borrower.id}?notice=payment#months`}
              caption={`Active records stay here. A line through an amount means ${borrower.name} paid that month, so it is closed.`}
            />
          </div>
        </section>

        <div
          className={
            canEdit
              ? "mt-8 grid min-w-0 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]"
              : "mt-8 min-w-0"
          }
        >
          <div className="min-w-0 space-y-5">
            <h2 id="records" className="scroll-mt-24 font-serif text-3xl tracking-tight">
              Records
            </h2>
            {loans.length === 0 ? (
              <p className="text-sm text-muted">No amounts yet.</p>
            ) : (
              loans.map((loan) => (
                <LoanCard
                  key={loan.id}
                  loan={loan}
                  payments={payments.filter((payment) => payment.loanId === loan.id)}
                  today={today}
                  canEdit={canEdit}
                />
              ))
            )}
          </div>
          {canEdit && (
            <div className="min-w-0 lg:sticky lg:top-20">
              <GiveMoneyForm
                people={[]}
                today={today}
                locked={{ id: borrower.id, name: borrower.name }}
              />
            </div>
          )}
        </div>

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
