import Link from "next/link";
import { Archive, ArrowLeft, CalendarDays, Percent } from "lucide-react";
import { IconWell, Initials, SectionTitle } from "@/components/icons";
import { InterestPersonFilter } from "@/components/interest-person-filter";
import { DbError, NeonSetup } from "@/components/neon-setup";
import { StatCard } from "@/components/stat-card";
import { databaseMode } from "@/lib/db";
import {
  firstQuery,
  formatDate,
  formatINR,
  formatRate,
  isOpen,
  safeErrorMessage,
} from "@/lib/format";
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
  const actor = await getActor();
  if (databaseMode() === "unconfigured") return <NeonSetup />;
  const query = await searchParams;
  const personId = firstQuery(query.person);
  const loanId = firstQuery(query.loan);
  const hideName =
    actor.role === "viewer" || Boolean(personId && isUuid(personId));
  const showBorrowerRate = actor.role === "admin";
  const isAdmin = actor.role === "admin";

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

  const selectedPersonId =
    personId && isUuid(personId) ? personId : null;
  const loans = data.loans.filter((loan) => {
    if (loanId && isUuid(loanId)) return loan.id === loanId;
    if (selectedPersonId) return loan.borrowerId === selectedPersonId;
    return true;
  });
  const open = loans.filter(
    (loan) => isOpen(loan.outstanding) && loan.monthlyInterest >= 0.01,
  );
  const closed = loans.filter(
    (loan) => !isOpen(loan.outstanding) || loan.monthlyInterest < 0.01,
  );
  const monthly = open.reduce((sum, loan) => sum + loan.monthlyInterest, 0);

  const backHref = (() => {
    if (loanId && isUuid(loanId)) return `/records/${loanId}`;
    if (selectedPersonId && isAdmin) return `/people/${selectedPersonId}`;
    return "/";
  })();

  const people = data.people
    .map((person) => ({ id: person.id, name: person.name }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="space-y-5">
      <Link
        href={backHref}
        className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-green"
      >
        <ArrowLeft size={16} strokeWidth={2.2} aria-hidden />
        Back
      </Link>

      {isAdmin && !loanId && (
        <InterestPersonFilter people={people} selectedId={selectedPersonId} />
      )}

      <StatCard eyebrow="Interest each month" amount={monthly} stats={[]} />

      <section>
        <SectionTitle icon={Percent}>Open</SectionTitle>
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)]">
          {open.length === 0 ? (
            <li className="px-4 py-3.5 text-sm text-muted">None</li>
          ) : (
            open.map((loan) => {
              const due = nextInterestDue(loan, data.payments, data.today);
              return (
                <li key={loan.id}>
                  <Link
                    href={`/records/${loan.id}`}
                    className="flex min-h-12 items-center gap-3 px-3.5 py-3 text-sm active:bg-paper/70"
                  >
                    {hideName ? (
                      <IconWell icon={CalendarDays} tone="soft" size="sm" />
                    ) : (
                      <Initials name={loan.borrowerName} />
                    )}
                    <span className="min-w-0 flex-1">
                      {!hideName && (
                        <span className="block truncate font-medium">
                          {loan.borrowerName}
                        </span>
                      )}
                      <span
                        className={hideName ? "font-medium" : "text-xs text-muted"}
                      >
                        {formatDate(loan.givenOn)}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block font-semibold">
                        {formatINR(loan.monthlyInterest)}
                      </span>
                      <span className="block text-xs text-muted">
                        {formatRate(loan.monthlyRate)}
                        {showBorrowerRate && loan.borrowerRate > 0
                          ? ` · they ${formatRate(loan.borrowerRate)}`
                          : ""}
                        {due ? ` · ${formatDate(due.dueOn)}` : ""}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })
          )}
        </ul>
      </section>

      {closed.length > 0 && (
        <section>
          <SectionTitle icon={Archive}>Closed</SectionTitle>
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)]">
            {closed.map((loan) => (
              <li key={loan.id}>
                <Link
                  href={`/records/${loan.id}`}
                  className="flex min-h-12 items-center gap-3 px-3.5 py-3 text-sm active:bg-paper/70"
                >
                  {hideName ? (
                    <IconWell icon={Archive} tone="paper" size="sm" />
                  ) : (
                    <Initials name={loan.borrowerName} />
                  )}
                  <span className="min-w-0 flex-1">
                    {!hideName && (
                      <span className="block truncate font-medium">
                        {loan.borrowerName}
                      </span>
                    )}
                    <span
                      className={hideName ? "font-medium" : "text-xs text-muted"}
                    >
                      {formatDate(loan.givenOn)}
                    </span>
                  </span>
                  <span className="shrink-0 text-muted">{formatINR(0)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
