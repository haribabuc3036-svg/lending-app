import Link from "next/link";
import { connection } from "next/server";
import { DuesList } from "@/components/dues-list";
import { MonthTable } from "@/components/month-table";
import { DbError, NeonSetup } from "@/components/neon-setup";
import { Notice } from "@/components/notice";
import { primaryButton } from "@/components/ui";
import { databaseMode } from "@/lib/db";
import { firstQuery, formatDate, formatINR, paymentLabel, safeErrorMessage } from "@/lib/format";
import { getDashboard, getPersonLedger, type Dashboard } from "@/lib/ledger";
import { buildMonthTable, nextBill, upcomingDues } from "@/lib/months";
import { getActor } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: PageProps<"/">) {
  await connection();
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
    <div className="space-y-3">
      <Notice notice={firstQuery(params.notice)} error={firstQuery(params.error)} />
      <Link href="/new" className={primaryButton}>
        Add new entry
      </Link>
      {data.people.length === 0 ? (
        <p className="text-xs text-muted">No records yet.</p>
      ) : (
        <div className="flex flex-col gap-2 min-[640px]:flex-row min-[640px]:items-start">
          <section className="w-full shrink-0 rounded-2xl bg-green-deep px-2 py-2 text-white min-[640px]:w-44">
            <p className="text-[10px] text-white/70">Interest each month</p>
            <p className="font-serif text-lg leading-tight">{formatINR(data.monthlyInterest)}</p>
            {bill && (
              <p className="text-[10px] text-white/75">Next due {bill.dueText}</p>
            )}
            <dl className="mt-2 space-y-1 border-t border-white/15 pt-2 text-[10px]">
              <div className="flex items-baseline justify-between gap-1">
                <dt className="min-w-0 text-white/70">Still with them</dt>
                <dd className="font-semibold">{formatINR(data.outstanding)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-1">
                <dt className="text-white/70">Given</dt>
                <dd className="font-semibold">{formatINR(data.givenTotal)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-1">
                <dt className="text-white/70">Returned</dt>
                <dd className="font-semibold">{formatINR(data.returnedTotal)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-1">
                <dt className="min-w-0 text-white/70">Interest received</dt>
                <dd className="font-semibold">{formatINR(data.interestAllTime)}</dd>
              </div>
            </dl>
          </section>
          <div className="min-w-0 flex-1">
            <MonthTable
              columns={months.columns}
              rows={months.rows}
              canEdit
              showDueDates={false}
              returnTo="/?notice=payment#months"
              interestHref="/interest"
            />
            <DuesList items={dues} />
          </div>
        </div>
      )}

      <section id="people">
        <h2 className="font-serif text-sm">People</h2>
        {data.people.length === 0 ? (
          <p className="mt-1 text-xs text-muted">None yet.</p>
        ) : (
          <ul className="mt-1 divide-y divide-line rounded-xl border border-line bg-card px-3">
            {data.people.map((person) => {
              const personDues = upcomingDues(
                data.loans.filter((loan) => loan.borrowerId === person.id),
                data.payments,
                data.today,
              );
              return (
                <li key={person.id} className="py-1.5">
                  <Link
                    href={`/people/${person.id}`}
                    className="flex items-baseline justify-between gap-2 text-xs"
                  >
                    <span className="min-w-0 truncate font-medium">{person.name}</span>
                    <span className="shrink-0 text-muted">{formatINR(person.monthlyInterest)}</span>
                  </Link>
                  {personDues.length > 0 && (
                    <DuesList
                      items={personDues}
                      title="Dues"
                      showName={false}
                      step={5}
                      compact
                    />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section id="payments">
        <h2 className="font-serif text-sm">Payments</h2>
        {data.payments.length === 0 ? (
          <p className="mt-1 text-xs text-muted">None yet.</p>
        ) : (
          <ul className="mt-1 divide-y divide-line rounded-xl border border-line bg-card px-3">
            {data.payments.map((payment) => (
              <li key={payment.id}>
                <Link
                  href={`/records/${payment.loanId}`}
                  className="flex items-baseline justify-between gap-2 py-1.5 text-xs"
                >
                  <span className="min-w-0 truncate">
                    {payment.borrowerName}
                    <span className="text-muted">
                      {" "}
                      · {paymentLabel(payment.kind)} · {formatDate(payment.paidOn)}
                    </span>
                  </span>
                  <span className="shrink-0 font-medium">{formatINR(payment.amount)}</span>
                </Link>
              </li>
            ))}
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
    return <p className="text-xs text-muted">No records.</p>;
  }

  let ledger: Awaited<ReturnType<typeof getPersonLedger>>;
  try {
    ledger = await getPersonLedger(borrowerId);
  } catch (err) {
    return <DbError message={safeErrorMessage(err)} />;
  }
  if (!ledger?.summary) {
    return <p className="text-xs text-muted">No records.</p>;
  }

  const { borrower, summary, loans, payments, today } = ledger;
  const months = buildMonthTable(loans, payments, today, "loan");
  const bill = nextBill(months.rows);
  const dues = upcomingDues(loans, payments, today);

  return (
    <div className="space-y-3">
      <h1 className="font-serif text-xl tracking-tight">{borrower.name}</h1>
      <Notice notice={notice} error={error} />
      <section className="rounded-2xl bg-green-deep px-3 py-3 text-white">
        <p className="text-xs text-white/70">You have to pay</p>
        <p className="font-serif text-2xl tracking-tight">{formatINR(bill?.amount ?? 0)}</p>
        {bill ? (
          <p className="mt-1 text-[10px] text-white/75">Due {bill.dueText}</p>
        ) : (
          <p className="mt-1 text-[10px] text-white/75">Nothing is due right now.</p>
        )}
        <dl className="mt-3 grid grid-cols-4 gap-2 border-t border-white/15 pt-3">
          <div>
            <dt className="text-[10px] text-white/70">Taken</dt>
            <dd className="text-sm font-semibold">{formatINR(summary.given)}</dd>
          </div>
          <div>
            <dt className="text-[10px] text-white/70">Returned</dt>
            <dd className="text-sm font-semibold">{formatINR(summary.returned)}</dd>
          </div>
          <div>
            <dt className="text-[10px] text-white/70">Have to give</dt>
            <dd className="text-sm font-semibold">{formatINR(summary.outstanding)}</dd>
          </div>
          <div>
            <dt className="text-[10px] text-white/70">Interest paid</dt>
            <dd className="text-sm font-semibold">{formatINR(summary.interestCollected)}</dd>
          </div>
        </dl>
      </section>

      <MonthTable
        columns={months.columns}
        rows={months.rows}
        nameLabel="Record"
        canEdit={false}
        showDueDates
        returnTo="/?notice=payment#months"
        interestHref="/interest"
      />

      <DuesList items={dues} startOpen showName={false} />
    </div>
  );
}
