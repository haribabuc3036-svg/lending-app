import Link from "next/link";
import { connection } from "next/server";
import { GiveMoneyForm } from "@/components/give-money-form";
import { DbError, NeonSetup } from "@/components/neon-setup";
import { Notice } from "@/components/notice";
import { databaseMode } from "@/lib/db";
import {
  firstQuery,
  formatDate,
  formatINR,
  isOpen,
  paymentLabel,
  safeErrorMessage,
} from "@/lib/format";
import { getDashboard, type Dashboard, type PersonSummary } from "@/lib/ledger";
import { buildMonthTable, nextBill, type MonthRow, type NextBill } from "@/lib/months";
import { MonthTable } from "@/components/month-table";
import { getActor } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: PageProps<"/">) {
  await connection();
  const actor = await getActor();
  const canEdit = actor.role === "admin";
  const params = await searchParams;

  if (databaseMode() === "unconfigured") return <NeonSetup />;

  let data: Dashboard;
  try {
    data = await getDashboard(
      actor.role === "viewer"
        ? actor.borrowerId || "00000000-0000-0000-0000-000000000000"
        : undefined,
    );
  } catch (error) {
    return <DbError message={safeErrorMessage(error)} />;
  }

  const people = [...data.people].sort((a, b) => a.name.localeCompare(b.name));
  const months = buildMonthTable(data.loans, data.payments, data.today, "person");
  const bill = nextBill(months.rows);
  return (
    <div
      className={
        canEdit
          ? "grid min-w-0 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]"
          : "min-w-0"
      }
    >
      <div className={canEdit ? "order-2 min-w-0 space-y-8 lg:order-1" : "min-w-0 space-y-8"}>
        <Notice
          notice={firstQuery(params.notice)}
          error={firstQuery(params.error)}
        />
        {!canEdit && (
          <p className="text-sm leading-6 text-muted">
            Signed in as {actor.username}. These are your records.
          </p>
        )}
        {data.people.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            <Hero data={data} bill={bill} viewer={!canEdit} />
            <section id="months" className="scroll-mt-24">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 className="font-serif text-3xl tracking-tight">Each month</h2>
                <PageLinks />
              </div>
              <div className="mt-4">
                <MonthTable
                  columns={months.columns}
                  rows={months.rows}
                  canEdit={canEdit}
                  returnTo="/?notice=payment#months"
                  caption="Active records stay here. A line through an amount means that month is closed. Open a name or an amount to see that person."
                />
              </div>
            </section>
            <PeopleList people={data.people} rows={months.rows} />
            <RecentPayments data={data} />
          </>
        )}
      </div>
      {canEdit && (
        <div className="order-1 min-w-0 lg:sticky lg:top-20 lg:order-2">
          <GiveMoneyForm people={people} today={data.today} />
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 items-baseline justify-between gap-3 sm:block">
      <dt className="text-sm text-white/70">{label}</dt>
      <dd className="shrink-0 text-right font-serif text-lg sm:mt-1 sm:text-left sm:text-2xl">
        {value}
      </dd>
    </div>
  );
}

function EmptyState() {
  return (
    <section className="rounded-3xl border border-dashed border-line bg-card px-5 py-10 sm:px-6 sm:py-12">
      <h1 className="font-serif text-3xl tracking-tight sm:text-4xl">No money given yet</h1>
      <p className="mt-3 max-w-md text-sm leading-6 text-muted">
        Enter a person, the amount, and the monthly interest. You can add more
        than one record for the same person later.
      </p>
    </section>
  );
}

function Hero({
  data,
  bill,
  viewer,
}: {
  data: Dashboard;
  bill: NextBill | null;
  viewer: boolean;
}) {
  return (
    <section className="rounded-3xl bg-green-deep px-4 py-6 text-white sm:px-6 sm:py-7">
      <p className="text-sm text-white/70">
        {viewer ? "You have to pay" : "Interest you will get each month"}
      </p>
      <p className="mt-2 break-words font-serif text-4xl tracking-tight sm:text-5xl">
        {formatINR(viewer ? (bill?.amount ?? 0) : data.monthlyInterest)}
      </p>
      <p className="mt-3 max-w-xl text-sm leading-6 text-white/75">
        {viewer
          ? bill
            ? `Due ${bill.dueText}.`
            : "Nothing is due right now."
          : `From ${data.openCount} open ${data.openCount === 1 ? "record" : "records"}.${bill ? ` Next due ${bill.dueText}.` : ""} In ${data.monthLabel}, ${formatINR(data.interestThisMonth)} of interest has been entered${data.principalThisMonth > 0 ? `, and ${formatINR(data.principalThisMonth)} was returned` : ""}.`}
      </p>
      <dl className="mt-6 grid grid-cols-1 gap-3 border-t border-white/15 pt-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Still with people" value={formatINR(data.outstanding)} />
        <Stat label="Given" value={formatINR(data.givenTotal)} />
        <Stat label="Returned" value={formatINR(data.returnedTotal)} />
        <Stat label="Interest received" value={formatINR(data.interestAllTime)} />
      </dl>
    </section>
  );
}

function PageLinks() {
  return (
    <nav className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold">
      <a href="#months" className="inline-flex min-h-11 items-center text-green">
        Months
      </a>
      <a href="#people" className="inline-flex min-h-11 items-center text-green">
        People
      </a>
      <a href="#payments" className="inline-flex min-h-11 items-center text-green">
        Payments
      </a>
    </nav>
  );
}

function PeopleList({
  people,
  rows,
}: {
  people: PersonSummary[];
  rows: MonthRow[];
}) {
  const paidThisMonth = new Set(
    rows
      .filter((row) => {
        const current = row.cells.find((cell) => cell.current);
        const person = people.find((item) => item.id === row.personId);
        if (!current || !person || current.status !== "paid") return false;
        return Math.round(current.due * 100) >= Math.round(person.monthlyInterest * 100);
      })
      .map((row) => row.personId),
  );
  return (
    <section id="people" className="scroll-mt-24">
      <h2 className="font-serif text-3xl tracking-tight">People</h2>
      <ul className="mt-4 grid gap-3">
        {people.map((person) => (
          <li key={person.id}>
            <Link
              href={`/people/${person.id}`}
              className="block rounded-3xl border border-line bg-card p-4 transition hover:border-green"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="break-words font-serif text-2xl">{person.name}</h3>
                  <p className="text-sm text-muted">
                    {person.openLoanCount} open · {person.loanCount}{" "}
                    {person.loanCount === 1 ? "record" : "records"}
                    {person.phone ? ` · ${person.phone}` : ""}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  {!isOpen(person.outstanding) && person.loanCount > 0 ? (
                    <span className="rounded-full bg-paper px-2 py-0.5 text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                      Settled
                    </span>
                  ) : (
                    <>
                      <p
                        className={`font-serif text-2xl ${
                          paidThisMonth.has(person.id) ? "text-muted line-through decoration-2" : ""
                        }`}
                      >
                        {paidThisMonth.has(person.id) && <span className="sr-only">Paid. </span>}
                        {formatINR(person.monthlyInterest)}
                      </p>
                      <p className="text-xs uppercase tracking-[0.12em] text-muted">
                        {paidThisMonth.has(person.id) ? "paid this month" : "each month"}
                      </p>
                    </>
                  )}
                </div>
              </div>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-muted">Given</dt>
                  <dd className="text-right font-medium">{formatINR(person.given)}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-muted">Still out</dt>
                  <dd className="text-right font-medium">{formatINR(person.outstanding)}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-muted">Interest in</dt>
                  <dd className="text-right font-medium">
                    {formatINR(person.interestCollected)}
                  </dd>
                </div>
              </dl>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function RecentPayments({ data }: { data: Dashboard }) {
  return (
    <section id="payments" className="scroll-mt-24">
      <h2 className="font-serif text-3xl tracking-tight">Recent payments</h2>
      {data.recent.length === 0 ? (
        <p className="mt-3 text-sm text-muted">
          Interest and overall payments will show up here.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-line rounded-3xl border border-line bg-card px-5">
          {data.recent.map((payment) => (
            <li key={payment.id} className="py-1 text-sm">
              <Link
                href={`/people/${payment.borrowerId}#payment-${payment.id}`}
                className="flex min-h-12 flex-col justify-center gap-1 py-2 hover:text-green sm:flex-row sm:items-baseline sm:justify-between"
              >
                <span className="min-w-0 break-words">
                  <span className="font-medium">{payment.borrowerName}</span>
                  <span className="text-muted">
                    {" "}
                    · {paymentLabel(payment.kind)} · {formatDate(payment.paidOn)}
                  </span>
                </span>
                <span className="font-medium">{formatINR(payment.amount)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
