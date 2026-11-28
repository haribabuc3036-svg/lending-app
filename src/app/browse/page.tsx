import Link from "next/link";
import { connection } from "next/server";
import { DbError, NeonSetup } from "@/components/neon-setup";
import { databaseMode } from "@/lib/db";
import { formatDate, formatINR, paymentLabel, safeErrorMessage } from "@/lib/format";
import { getDashboard, type Dashboard } from "@/lib/ledger";
import { getActor } from "@/lib/session";

export const dynamic = "force-dynamic";

const linkClass = "block rounded-xl border border-line bg-card px-3 py-2 text-xs font-semibold text-green";

export default async function BrowsePage() {
  await connection();
  const actor = await getActor();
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

  return (
    <div className="space-y-4">
      <nav className="grid grid-cols-3 gap-2 text-xs">
        <Link href="/" className={linkClass}>
          Months
        </Link>
        <a href="#people" className={linkClass}>
          People
        </a>
        <a href="#payments" className={linkClass}>
          Payments
        </a>
      </nav>

      <section id="people">
        <h1 className="font-serif text-base">People</h1>
        <ul className="mt-2 divide-y divide-line rounded-xl border border-line bg-card px-3">
          {data.people.map((person) => (
            <li key={person.id}>
              <Link
                href={`/people/${person.id}`}
                className="flex items-baseline justify-between gap-2 py-2 text-xs"
              >
                <span className="min-w-0 truncate font-medium">{person.name}</span>
                <span className="shrink-0 text-muted">{formatINR(person.monthlyInterest)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="payments">
        <h1 className="font-serif text-base">Payments</h1>
        {data.recent.length === 0 ? (
          <p className="mt-2 text-xs text-muted">None yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line rounded-xl border border-line bg-card px-3">
            {data.recent.map((payment) => (
              <li key={payment.id}>
                <Link
                  href={`/records/${payment.loanId}`}
                  className="flex items-baseline justify-between gap-2 py-2 text-xs"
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
