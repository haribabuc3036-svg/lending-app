import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { LoanCard } from "@/components/loan-card";
import { DbError, NeonSetup } from "@/components/neon-setup";
import { NoteForm } from "@/components/note-form";
import { Notice } from "@/components/notice";
import { MonthTable } from "@/components/month-table";
import { PlacementForm } from "@/components/placement-form";
import { ScrollToHash } from "@/components/scroll-to-hash";
import { StatCard } from "@/components/stat-card";
import { databaseMode } from "@/lib/db";
import {
  firstQuery,
  formatDate,
  formatINR,
  formatRate,
  isOpen,
  placementLabel,
  safeErrorMessage,
} from "@/lib/format";
import { getLoan, getLoanRecord } from "@/lib/ledger";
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
  const actor = await getActor();
  const canEdit = actor.role === "admin";
  if (databaseMode() === "unconfigured") return <NeonSetup />;

  const { id } = await params;
  if (!isUuid(id)) notFound();
  const query = await searchParams;

  let record: Awaited<ReturnType<typeof getLoanRecord>>;
  try {
    record = await getLoanRecord(id);
  } catch (error) {
    return <DbError message={safeErrorMessage(error)} />;
  }
  if (!record) notFound();

  const { loan, payments, today } = record;
  if (actor.role === "viewer" && actor.borrowerId !== loan.borrowerId) {
    redirect(actor.borrowerId ? `/people/${actor.borrowerId}` : "/");
  }

  const months = buildMonthTable([loan], payments, today, "loan", {
    showBorrowerRate: canEdit,
  });
  const interestDue = nextInterestDue(loan, payments, today);
  const open = isOpen(loan.outstanding);
  const partial = open && loan.principalPaid >= 0.01;
  const back = canEdit ? `/people/${loan.borrowerId}` : "/";
  const here = `/records/${loan.id}?notice=payment`;
  const where = placementLabel(loan.placement, loan.placementName);

  return (
    <div className="space-y-3 sm:space-y-4">
      <ScrollToHash />
      <Link
        href={back}
        className="inline-flex min-h-8 items-center gap-1 text-[11px] font-semibold text-green sm:min-h-9 sm:text-xs"
      >
        <ArrowLeft size={14} strokeWidth={2.2} aria-hidden />
        {canEdit ? loan.borrowerName : "Home"}
      </Link>

      <div>
        <p className="text-[11px] text-muted sm:text-xs">{formatDate(loan.givenOn)}</p>
        <h1 className="mt-0.5 break-words font-serif text-lg tracking-tight sm:text-xl">
          {partial ? (
            <span className="text-muted line-through decoration-2">
              {formatINR(loan.principal)}
            </span>
          ) : (
            formatINR(loan.principal)
          )}
        </h1>
        {partial && (
          <p className="font-serif text-sm sm:text-base">{formatINR(loan.outstanding)} left</p>
        )}
        <p className="mt-1 text-[11px] text-muted sm:text-xs">
          {formatRate(loan.monthlyRate)} each month
          {canEdit && loan.borrowerRate > 0
            ? ` · they ${formatRate(loan.borrowerRate)}`
            : ""}
        </p>
        {canEdit && where && <p className="mt-1 text-[11px] text-muted sm:text-xs">{where}</p>}
      </div>

      <Notice notice={firstQuery(query.notice)} error={firstQuery(query.error)} />

      <StatCard
        eyebrow={canEdit ? "Interest each month" : "You have to pay"}
        amount={canEdit ? loan.monthlyInterest : (interestDue?.amount ?? 0)}
        hint={
          interestDue
            ? canEdit
              ? `Next due ${formatDate(interestDue.dueOn)}`
              : `Due ${formatDate(interestDue.dueOn)}`
            : undefined
        }
        extras={
          canEdit && loan.borrowerMonthlyInterest >= 0.01 ? (
            <p className="mt-1.5 flex items-center gap-1.5 text-[10px] text-white/75 sm:text-[11px]">
              <ArrowUpRight size={12} strokeWidth={2.2} aria-hidden />
              They get {formatINR(loan.borrowerMonthlyInterest)} each month
            </p>
          ) : null
        }
        stats={[]}
      />

      <PlacementForm
        id={loan.id}
        placement={loan.placement}
        placementName={loan.placementName}
        borrowerRate={loan.borrowerRate}
        canEdit
        returnTo={`/records/${loan.id}?notice=loan-updated`}
      />

      <NoteForm
        id={loan.id}
        notes={loan.notes}
        canEdit={canEdit}
        returnTo={`/records/${loan.id}?notice=loan-updated`}
      />

      <NoteForm
        id={loan.id}
        notes={loan.borrowerNotes}
        canEdit={canEdit || actor.role === "viewer"}
        kind="borrower"
        asOwner={actor.role === "viewer"}
        returnTo={`/records/${loan.id}?notice=loan-updated`}
      />

      <section id="months">
        <MonthTable
          columns={months.columns}
          rows={months.rows}
          nameLabel="Record"
          canEdit={canEdit}
          showDetailsLink={false}
          returnTo={`${here}#months`}
        />
      </section>

      <LoanCard
        loan={loan}
        payments={payments}
        today={today}
        canEdit={canEdit}
        showDetailsLink={false}
        returnTo={here}
      />
    </div>
  );
}
