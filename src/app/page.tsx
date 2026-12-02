import Link from "next/link";
import {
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
    <div className="space-y-5">
      <Notice notice={firstQuery(params.notice)} error={firstQuery(params.error)} />
      <div className="grid grid-cols-2 gap-2">
        <Link
          href="/new"
          className="inline-flex min-h-11 touch-manipulation items-center justify-center gap-1.5 rounded-full bg-green px-3 py-2.5 text-sm font-semibold text-white shadow-[0_10px_22px_-12px_rgba(14,107,79,0.85)] transition hover:bg-green-deep"
        >
          <Plus size={17} strokeWidth={2.2} aria-hidden />
          <span className="truncate">Add entry</span>
        </Link>
        <Link
          href="/interest"
          className="inline-flex min-h-11 touch-manipulation items-center justify-center gap-1.5 rounded-full border border-green bg-white px-3 py-2.5 text-sm font-semibold text-green transition hover:bg-green/5"
        >
          <Percent size={17} strokeWidth={2.2} aria-hidden />
          <span className="truncate">Interest</span>
        </Link>
      </div>
      {data.people.length === 0 ? (
        <p className="text-sm text-muted">No records yet.</p>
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
          <p className="mt-2 text-sm text-muted">None yet.</p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)]">
            {data.people.map((person) => {
              const personDues = upcomingDues(
                data.loans.filter((loan) => loan.borrowerId === person.id),
                data.payments,
                data.today,
              );
              return (
                <li key={person.id} className="px-3.5 py-3">
                  <Link
                    href={`/people/${person.id}`}
                    className="flex min-h-11 items-center gap-3 text-sm active:opacity-80"
                  >
                    <Initials name={person.name} />
                    <span className="min-w-0 flex-1 truncate font-medium">{person.name}</span>
                    <span className="shrink-0 font-semibold text-muted">
                      {formatINR(person.monthlyInterest)}
                    </span>
                    <ChevronRight size={16} className="shrink-0 text-line" aria-hidden />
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
          <p className="mt-2 text-sm text-muted">None yet.</p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)]">
            {data.payments.map((payment) => {
              const Icon = paymentIcon(payment.kind);
              return (
                <li key={payment.id}>
                  <Link
                    href={`/records/${payment.loanId}`}
                    className="flex min-h-12 items-center gap-3 px-3.5 py-3 text-sm active:bg-paper/70"
                  >
                    <IconWell
                      icon={Icon}
                      tone={payment.kind === "interest" ? "copper" : "soft"}
                      size="sm"
                    />
                    <span className="min-w-0 flex-1 truncate">
                      <span className="font-medium">{payment.borrowerName}</span>
                      <span className="block text-xs text-muted">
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
    return <p className="text-sm text-muted">No records.</p>;
  }

  let ledger: Awaited<ReturnType<typeof getPersonLedger>>;
  try {
    ledger = await getPersonLedger(borrowerId);
  } catch (err) {
    return <DbError message={safeErrorMessage(err)} />;
  }
  if (!ledger?.summary) {
    return <p className="text-sm text-muted">No records.</p>;
  }

  const { borrower, summary, loans, payments, today } = ledger;
  const months = buildMonthTable(loans, payments, today, "loan", {
    showBorrowerRate: false,
  });
  const bill = nextBill(months.rows);
  const dues = upcomingDues(loans, payments, today);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Initials name={borrower.name} className="h-11 w-11 text-sm" />
        <h1 className="min-w-0 flex-1 truncate font-serif text-2xl tracking-tight">
          {borrower.name}
        </h1>
        <Link
          href="/interest"
          className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border border-green bg-white px-3 text-xs font-semibold text-green sm:min-h-10 sm:gap-1.5 sm:px-3.5 sm:text-sm"
        >
          <Percent size={14} strokeWidth={2.2} aria-hidden />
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
    </div>
  );
}
