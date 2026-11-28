import Link from "next/link";
import { connection } from "next/server";
import { MonthTable } from "@/components/month-table";
import { DbError, NeonSetup } from "@/components/neon-setup";
import { Notice } from "@/components/notice";
import { primaryButton } from "@/components/ui";
import { databaseMode } from "@/lib/db";
import { firstQuery, formatDate, formatINR, paymentLabel, safeErrorMessage } from "@/lib/format";
import { getDashboard, type Dashboard } from "@/lib/ledger";
import { buildMonthTable, nextBill, upcomingDues, type DueLine } from "@/lib/months";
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

  const months = buildMonthTable(data.loans, data.payments, data.today, "person");
  const bill = nextBill(months.rows);
  const interestAmount = canEdit ? data.monthlyInterest : (bill?.amount ?? 0);
  return (
    <div className="space-y-3">
      <Notice notice={firstQuery(params.notice)} error={firstQuery(params.error)} />
      {canEdit && (
        <Link href="/new" className={primaryButton}>
          Add new entry
        </Link>
      )}
      {data.people.length === 0 ? (
        <p className="text-xs text-muted">No records yet.</p>
      ) : (
        <div className="flex flex-col gap-2 min-[640px]:flex-row min-[640px]:items-start">
          <section className="w-full shrink-0 rounded-2xl bg-green-deep px-2 py-2 text-white min-[640px]:w-44">
            <p className="text-[10px] text-white/70">
              {canEdit ? "Interest each month" : "You have to pay"}
            </p>
            <p className="font-serif text-lg leading-tight">{formatINR(interestAmount)}</p>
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
              canEdit={canEdit}
              showDueDates={!canEdit}
              returnTo="/?notice=payment#months"
              interestHref="/interest"
            />
            <HomeDues
              items={upcomingDues(data.loans, data.payments, data.today)}
              startOpen={!canEdit}
            />
          </div>
        </div>
      )}

      <section id="people">
        <h2 className="font-serif text-sm">People</h2>
        {data.people.length === 0 ? (
          <p className="mt-1 text-xs text-muted">None yet.</p>
        ) : (
          <ul className="mt-1 divide-y divide-line rounded-xl border border-line bg-card px-3">
            {data.people.map((person) => (
              <li key={person.id}>
                <Link
                  href={`/people/${person.id}`}
                  className="flex items-baseline justify-between gap-2 py-1.5 text-xs"
                >
                  <span className="min-w-0 truncate font-medium">{person.name}</span>
                  <span className="shrink-0 text-muted">{formatINR(person.monthlyInterest)}</span>
                </Link>
              </li>
            ))}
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

function HomeDues({ items, startOpen }: { items: DueLine[]; startOpen: boolean }) {
  const list = (
    <ul className="divide-y divide-line px-3">
      {items.length === 0 ? (
        <li className="py-1.5 text-xs text-muted">None</li>
      ) : (
        items.map((item) => (
          <li key={`${item.href}-${item.dueOn}`}>
            <Link
              href={item.href}
              className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-baseline gap-2 py-1.5 text-xs"
            >
              <span className="truncate font-medium">{item.name}</span>
              <span>{formatINR(item.amount)}</span>
              <span className="text-muted">{formatDate(item.dueOn)}</span>
            </Link>
          </li>
        ))
      )}
    </ul>
  );

  if (startOpen) {
    return (
      <section className="mt-2 rounded-xl border border-line bg-card">
        <h2 className="px-3 py-2 text-xs font-semibold">Dues</h2>
        {list}
      </section>
    );
  }

  return (
    <details className="mt-2 rounded-xl border border-line bg-card">
      <summary className="!min-h-8 cursor-pointer px-3 text-xs font-semibold">Dues</summary>
      <div className="border-t border-line">{list}</div>
    </details>
  );
}
