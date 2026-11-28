import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { LoanCard } from "@/components/loan-card";
import { DbError, NeonSetup } from "@/components/neon-setup";
import { Notice } from "@/components/notice";
import { MonthTable } from "@/components/month-table";
import { ScrollToHash } from "@/components/scroll-to-hash";
import { databaseMode } from "@/lib/db";
import {
  firstQuery,
  formatDate,
  formatINR,
  formatRate,
  isOpen,
  safeErrorMessage,
} from "@/lib/format";
import { getLoan, getPersonLedger } from "@/lib/ledger";
import { buildMonthTable, nextInterestDue } from "@/lib/months";
import { isUuid } from "@/lib/parse";
import { getActor } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  try {
    await connection();
    const loan = isUuid(id) ? await getLoan(id) : null;
    if (!loan) return { title: "Finance Management" };
    return { title: `${formatDate(loan.givenOn)} · ${loan.borrowerName} · Finance Management` };
  } catch {
    return { title: "Finance Management" };
  }
}

export default async function RecordPage({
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
  if (!isUuid(id)) notFound();
  const query = await searchParams;

  let loan: Awaited<ReturnType<typeof getLoan>>;
  try {
    loan = await getLoan(id);
  } catch (error) {
    return <DbError message={safeErrorMessage(error)} />;
  }
  if (!loan) notFound();
  if (actor.role === "viewer" && actor.borrowerId !== loan.borrowerId) {
    redirect(actor.borrowerId ? `/people/${actor.borrowerId}` : "/");
  }

  let ledger: Awaited<ReturnType<typeof getPersonLedger>>;
  try {
    ledger = await getPersonLedger(loan.borrowerId);
  } catch (error) {
    return <DbError message={safeErrorMessage(error)} />;
  }
  if (!ledger) notFound();

  const payments = ledger.payments.filter((payment) => payment.loanId === loan.id);
  const months = buildMonthTable([loan], payments, ledger.today, "loan");
  const interestDue = nextInterestDue(loan, payments, ledger.today);
  const open = isOpen(loan.outstanding);
  const partial = open && loan.principalPaid >= 0.01;
  const back = `/people/${loan.borrowerId}`;
  const here = `/records/${loan.id}?notice=payment`;

  return (
    <div>
      <ScrollToHash />
      <Link href={back} className="inline-flex min-h-11 items-center text-sm font-semibold text-green">
        ← {loan.borrowerName}
      </Link>
      <div className="mt-2">
        <p className="text-sm text-muted">{formatDate(loan.givenOn)}</p>
        <h1 className="mt-1 break-words font-serif text-4xl tracking-tight sm:text-5xl">
          {partial ? (
            <span className="text-muted line-through decoration-2">{formatINR(loan.principal)}</span>
          ) : (
            formatINR(loan.principal)
          )}
        </h1>
        {partial && (
          <p className="mt-1 font-serif text-2xl tracking-tight">{formatINR(loan.outstanding)} left</p>
        )}
        <p className="mt-1 text-sm text-muted">at {formatRate(loan.monthlyRate)} each month</p>
        {loan.notes && <p className="mt-2 max-w-xl text-sm leading-6">{loan.notes}</p>}
      </div>

      <div className="mt-6">
        <Notice notice={firstQuery(query.notice)} error={firstQuery(query.error)} />
      </div>

      <section className="rounded-3xl bg-green-deep px-4 py-6 text-white sm:px-6 sm:py-7">
        <p className="text-sm text-white/70">
          {canEdit ? "Interest on this record each month" : "You have to pay"}
        </p>
        <p className="mt-2 break-words font-serif text-4xl tracking-tight sm:text-5xl">
          {formatINR(canEdit ? loan.monthlyInterest : (interestDue?.amount ?? 0))}
        </p>
        {interestDue && (
          <p className="mt-3 text-sm leading-6 text-white/75">
            {canEdit
              ? `Next due ${formatDate(interestDue.dueOn)}.`
              : `Due ${formatDate(interestDue.dueOn)}.`}
          </p>
        )}
        {!canEdit && !interestDue && (
          <p className="mt-3 text-sm leading-6 text-white/75">Nothing is due right now.</p>
        )}
        {open && (
          <p className="mt-3 text-sm leading-6 text-white/75">
            {formatINR(loan.outstanding)} × {formatRate(loan.monthlyRate)} ={" "}
            {formatINR(loan.monthlyInterest)} each month
          </p>
        )}
      </section>

      <section id="months" className="mt-8 scroll-mt-24">
        <h2 className="font-serif text-3xl tracking-tight">Each month</h2>
        <div className="mt-4">
          <MonthTable
            columns={months.columns}
            rows={months.rows}
            nameLabel="Record"
            canEdit={canEdit}
            showDetails={false}
            returnTo={`${here}#months`}
            caption="This page is only this record. A line through an amount means that month is closed."
          />
        </div>
      </section>

      <div className="mt-8">
        <LoanCard
          loan={loan}
          payments={payments}
          today={ledger.today}
          canEdit={canEdit}
          showDetailsLink={false}
          returnTo={here}
        />
      </div>
    </div>
  );
}
