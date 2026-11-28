import Link from "next/link";
import { connection } from "next/server";
import { DbError, NeonSetup } from "@/components/neon-setup";
import { databaseMode } from "@/lib/db";
import { firstQuery, formatDate, formatINR, safeErrorMessage } from "@/lib/format";
import { getDashboard, type Dashboard } from "@/lib/ledger";
import { nextInterestDue } from "@/lib/months";
import { isUuid } from "@/lib/parse";
import { getActor } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function InterestPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const actor = await getActor();
  if (databaseMode() === "unconfigured") return <NeonSetup />;
  const query = await searchParams;
  const personId = firstQuery(query.person);
  const loanId = firstQuery(query.loan);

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

  const loans = data.loans.filter((loan) => {
    if (loanId && isUuid(loanId)) return loan.id === loanId;
    if (personId && isUuid(personId)) return loan.borrowerId === personId;
    return true;
  });
  const monthly = loans.reduce((sum, loan) => sum + loan.monthlyInterest, 0);

  return (
    <div>
      <p className="text-xs text-muted">Interest each month</p>
      <p className="font-serif text-xl">{formatINR(monthly)}</p>
      <ul className="mt-3 divide-y divide-line rounded-xl border border-line bg-card px-3">
        {loans.map((loan) => {
          const due = nextInterestDue(loan, data.payments, data.today);
          return (
            <li key={loan.id} className="flex items-baseline justify-between gap-2 py-2 text-xs">
              <Link href={`/records/${loan.id}`} className="min-w-0">
                <span className="block truncate font-medium">{loan.borrowerName}</span>
                <span className="text-muted">{formatDate(loan.givenOn)}</span>
              </Link>
              <span className="shrink-0 text-right">
                <span className="block font-medium">{formatINR(loan.monthlyInterest)}</span>
                {due && <span className="text-muted">{formatDate(due.dueOn)}</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
