import Link from "next/link";
import {
  Archive,
  ArrowDownLeft,
  ChevronRight,
  CircleDollarSign,
  Percent,
  Plus,
  Users,
  Wallet,
} from "lucide-react";
import { BorrowerTabs } from "@/components/borrower-tabs";
import { DuesList } from "@/components/dues-list";
import { IconWell, Initials, SectionTitle } from "@/components/icons";
import { MonthTable } from "@/components/month-table";
import { DbError, NeonSetup } from "@/components/neon-setup";
import { Notice } from "@/components/notice";
import { StatCard, ledgerStatIcons } from "@/components/stat-card";
import { databaseMode } from "@/lib/db";
import {
  firstQuery,
  formatDate,
  formatINR,
  isOpen,
  paymentLabel,
  safeErrorMessage,
} from "@/lib/format";
import { getDashboard, getPersonLedger, type Dashboard } from "@/lib/ledger";
import { buildMonthTable, nextBill, upcomingDues } from "@/lib/months";
import { getActor } from "@/lib/session";

export const dynamic = "force-dynamic";

function paymentIcon(kind: "interest" | "principal" | "partial") {
  if (kind === "interest") return Percent;
  if (kind === "partial") return ArrowDownLeft;
  return Wallet;
}

export default async function Home({ searchParams }: PageProps<"/">) {
  const actor = await getActor();
  const canEdit = actor.role === "admin";
  const params = await searchParams;

  if (databaseMode() === "unconfigured") return <NeonSetup />;

  if (!canEdit) {
    return <BorrowerHome borrowerId={actor.borrowerId} notice={firstQuery(params.notice)} error={firstQuery(params.error)} />;
  }

  let data: Dashboard;
  try {
    data = await getDashboard();
  } catch (error) {
    return <DbError message={safeErrorMessage(error)} />;
  }

  const months = buildMonthTable(data.loans, data.payments, data.today, "person");
  const bill = nextBill(months.rows);
  const dues = upcomingDues(data.loans, data.payments, data.today);

  return (
    <div className="space-y-3 sm:space-y-4">
      <Notice notice={firstQuery(params.notice)} error={firstQuery(params.error)} />
      <div className="grid grid-cols-2 gap-2">
        <Link
          href="/new"
          className="inline-flex min-h-9 touch-manipulation items-center justify-center gap-1.5 rounded-full bg-green px-3 py-2 text-xs font-semibold text-white shadow-[0_10px_22px_-12px_rgba(14,107,79,0.85)] transition hover:bg-green-deep sm:min-h-10 sm:text-sm"
        >
          <Plus size={15} strokeWidth={2.2} aria-hidden />
          <span className="truncate">Add entry</span>
        </Link>
        <Link
          href="/interest"
          className="inline-flex min-h-9 touch-manipulation items-center justify-center gap-1.5 rounded-full border border-green bg-white px-3 py-2 text-xs font-semibold text-green transition hover:bg-green/5 sm:min-h-10 sm:text-sm"
        >
          <Percent size={15} strokeWidth={2.2} aria-hidden />
          <span className="truncate">Interest</span>
        </Link>
      </div>
      {data.people.length === 0 ? (
        <p className="text-[11px] text-muted sm:text-xs">No records yet.</p>
      ) : (
        <div className="flex flex-col gap-3 min-[640px]:flex-row min-[640px]:items-start">
          <div className="w-full shrink-0 min-[640px]:w-52">
            <StatCard
              compact
              eyebrow="Interest each month"
              amount={data.monthlyInterest}
              hint={bill ? `Next due ${bill.dueText}` : undefined}
              stats={[
                { label: "Taken", value: data.givenTotal, icon: ledgerStatIcons.taken },
                { label: "Returned", value: data.returnedTotal, icon: ledgerStatIcons.returned },
                { label: "Have to give", value: data.outstanding, icon: ledgerStatIcons.outstanding },
                { label: "Interest paid", value: data.interestAllTime, icon: ledgerStatIcons.interest },
              ]}
            />
          </div>
          <div className="min-w-0 flex-1">
            <MonthTable
              columns={months.columns}
              rows={months.rows}
              canEdit
              showDueDates={false}
              showFilters={false}
              returnTo="/?notice=payment#months"
            />
            <DuesList items={dues} />
          </div>
        </div>
      )}

      <section id="people">
        <SectionTitle icon={Users}>People</SectionTitle>
        {data.people.length === 0 ? (
          <p className="mt-1.5 text-[11px] text-muted sm:text-xs">None yet.</p>
        ) : (
          <ul className="divide-y divide-line/70 overflow-hidden rounded-xl border border-line bg-card shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)] sm:rounded-2xl">
            {data.people.map((person) => {
              const personDues = upcomingDues(
                data.loans.filter((loan) => loan.borrowerId === person.id),
                data.payments,
                data.today,
              );
              return (
                <li key={person.id} className="px-2.5 py-2 sm:px-3 sm:py-2.5">
                  <Link
                    href={`/people/${person.id}`}
                    className="flex min-h-9 items-center gap-2 text-[11px] active:opacity-80 sm:min-h-10 sm:gap-2.5 sm:text-xs"
                  >
                    <Initials name={person.name} />
                    <span className="min-w-0 flex-1 truncate font-medium">{person.name}</span>
                    <span className="shrink-0 font-semibold text-muted">
                      {formatINR(person.monthlyInterest)}
                    </span>
                    <ChevronRight size={14} className="shrink-0 text-line sm:h-4 sm:w-4" aria-hidden />
                  </Link>
                  {personDues.length > 0 && (
                    <DuesList
                      items={personDues}
                      title="Dues"
                      showName={false}
                      step={5}
                      compact
                      startOpen={false}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section id="payments">
        <SectionTitle icon={CircleDollarSign}>Payments</SectionTitle>
        {data.payments.length === 0 ? (
          <p className="mt-1.5 text-[11px] text-muted sm:text-xs">None yet.</p>
        ) : (
          <ul className="divide-y divide-line/70 overflow-hidden rounded-xl border border-line bg-card shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)] sm:rounded-2xl">
            {data.payments.map((payment) => {
              const Icon = paymentIcon(payment.kind);
              return (
                <li key={payment.id}>
                  <Link
                    href={`/records/${payment.loanId}`}
                    className="flex min-h-9 items-center gap-2 px-2.5 py-2 text-[11px] active:bg-paper/70 sm:min-h-10 sm:gap-2.5 sm:px-3 sm:py-2.5 sm:text-xs"
                  >
                    <IconWell
                      icon={Icon}
                      tone={payment.kind === "interest" ? "copper" : "soft"}
                      size="sm"
                    />
                    <span className="min-w-0 flex-1 truncate">
                      <span className="font-medium">{payment.borrowerName}</span>
                      <span className="block text-[10px] text-muted sm:text-[11px]">
                        {paymentLabel(payment.kind)} · {formatDate(payment.paidOn)}
                      </span>
                    </span>
                    <span className="shrink-0 font-semibold">{formatINR(payment.amount)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

async function BorrowerHome({
  borrowerId,
  notice,
  error,
}: {
  borrowerId: string | null;
  notice?: string;
  error?: string;
}) {
  if (!borrowerId) {
    return <p className="text-[11px] text-muted sm:text-xs">No records.</p>;
  }

  let ledger: Awaited<ReturnType<typeof getPersonLedger>>;
  try {
    ledger = await getPersonLedger(borrowerId);
  } catch (err) {
    return <DbError message={safeErrorMessage(err)} />;
  }
  if (!ledger?.summary) {
    return <p className="text-[11px] text-muted sm:text-xs">No records.</p>;
  }

  const { borrower, summary, loans, payments, today } = ledger;
  const openLoans = loans.filter((loan) => isOpen(loan.outstanding));
  const closedLoans = loans
    .filter((loan) => !isOpen(loan.outstanding))
    .sort((a, b) => b.givenOn.localeCompare(a.givenOn));
  const months = buildMonthTable(openLoans, payments, today, "loan", {
    showBorrowerRate: false,
  });
  const bill = nextBill(months.rows);
  const dues = upcomingDues(openLoans, payments, today);
  const rowClass =
    "flex min-h-9 items-center gap-2 px-2.5 py-2 text-[11px] active:bg-paper/70 sm:min-h-10 sm:gap-2.5 sm:px-3 sm:py-2.5 sm:text-xs";

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="flex items-center gap-2">
        <Initials name={borrower.name} className="h-8 w-8 text-[10px] sm:h-9 sm:w-9 sm:text-[11px]" />
        <h1 className="min-w-0 flex-1 truncate font-serif text-lg tracking-tight sm:text-xl">
          {borrower.name}
        </h1>
        {closedLoans.length > 0 && (
          <a
            href="#closed"
            className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full border border-line bg-white px-2.5 text-[11px] font-semibold text-muted sm:min-h-9 sm:text-xs"
          >
            <Archive size={12} strokeWidth={2.2} aria-hidden />
            Closed
          </a>
        )}
        <Link
          href="/interest"
          className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full border border-green bg-white px-2.5 text-[11px] font-semibold text-green sm:min-h-9 sm:text-xs"
        >
          <Percent size={12} strokeWidth={2.2} aria-hidden />
          Interest
        </Link>
      </div>
      <Notice notice={notice} error={error} />
      <StatCard
        eyebrow="You have to pay"
        amount={bill?.amount ?? 0}
        hint={bill ? `Due ${bill.dueText}` : "Nothing is due right now."}
        stats={[
          { label: "Taken", value: summary.given, icon: ledgerStatIcons.taken },
          { label: "Returned", value: summary.returned, icon: ledgerStatIcons.returned },
          { label: "Have to give", value: summary.outstanding, icon: ledgerStatIcons.outstanding },
          {
            label: "Interest out",
            value: summary.interestCollected,
            icon: ledgerStatIcons.interest,
          },
        ]}
      />

      <MonthTable
        columns={months.columns}
        rows={months.rows}
        nameLabel="Record"
        canEdit={false}
        showDueDates
        returnTo="/?notice=payment#months"
      />

      <BorrowerTabs
        dues={dues}
        payments={payments.map((payment) => ({
          id: payment.id,
          loanId: payment.loanId,
          kind: payment.kind,
          amount: payment.amount,
          paidOn: payment.paidOn,
        }))}
      />

      {closedLoans.length > 0 && (
        <section id="closed" className="scroll-mt-24">
          <SectionTitle icon={Archive}>Closed</SectionTitle>
          <ul className="divide-y divide-line/70 overflow-hidden rounded-xl border border-line bg-card shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)] sm:rounded-2xl">
            {closedLoans.map((loan) => (
              <li key={loan.id}>
                <Link href={`/records/${loan.id}`} className={rowClass}>
                  <IconWell icon={Archive} tone="paper" size="sm" />
                  <span className="min-w-0 flex-1 font-medium">
                    {formatDate(loan.givenOn)}
                  </span>
                  <span className="shrink-0 text-muted">{formatINR(loan.principal)}</span>
                  <ChevronRight size={14} className="shrink-0 text-line" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
