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
  const closedOnly = firstQuery(query.view) === "closed";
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
  const open = loans
    .filter((loan) => isOpen(loan.outstanding) && loan.monthlyInterest >= 0.01)
    .map((loan) => ({
      loan,
      due: nextInterestDue(loan, data.payments, data.today),
    }))
    .sort((a, b) => {
      const aDue = a.due?.dueOn ?? null;
      const bDue = b.due?.dueOn ?? null;
      if (aDue && bDue && aDue !== bDue) return aDue.localeCompare(bDue);
      if (aDue && !bDue) return -1;
      if (!aDue && bDue) return 1;
      const byName = a.loan.borrowerName.localeCompare(b.loan.borrowerName);
      if (byName !== 0) return byName;
      return a.loan.givenOn.localeCompare(b.loan.givenOn);
    });
  const closed = loans
    .filter((loan) => !isOpen(loan.outstanding))
    .sort((a, b) => b.givenOn.localeCompare(a.givenOn));
  const monthly = open.reduce((sum, item) => sum + item.loan.monthlyInterest, 0);

  const backHref = (() => {
    if (loanId && isUuid(loanId)) return `/records/${loanId}`;
    if (selectedPersonId && isAdmin) return `/people/${selectedPersonId}`;
    return "/";
  })();

  const people = data.people
    .map((person) => ({ id: person.id, name: person.name }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const rowClass =
    "flex min-h-9 items-center gap-2 px-2.5 py-2 text-[11px] active:bg-paper/70 sm:min-h-10 sm:gap-2.5 sm:px-3 sm:py-2.5 sm:text-xs";

  return (
    <div className="space-y-3 sm:space-y-4">
      <Link
        href={backHref}
        className="inline-flex min-h-8 items-center gap-1 text-[11px] font-semibold text-green sm:min-h-9 sm:text-xs"
      >
        <ArrowLeft size={14} strokeWidth={2.2} aria-hidden />
        Back
      </Link>

      {isAdmin && !loanId && !closedOnly && (
        <InterestPersonFilter people={people} selectedId={selectedPersonId} />
      )}

      {!closedOnly && (
        <StatCard compact eyebrow="Interest each month" amount={monthly} stats={[]} />
      )}

      {!closedOnly && (
        <section>
          <SectionTitle icon={Percent}>Open</SectionTitle>
          <ul className="divide-y divide-line/70 overflow-hidden rounded-xl border border-line bg-card shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)] sm:rounded-2xl">
            {open.length === 0 ? (
              <li className="px-2.5 py-2 text-[11px] text-muted sm:text-xs">
                None
              </li>
            ) : (
              open.map(({ loan, due }) => (
                  <li key={loan.id}>
                    <Link href={`/records/${loan.id}`} className={rowClass}>
                      {hideName ? (
                        <IconWell icon={CalendarDays} tone="soft" size="sm" />
                      ) : (
                        <Initials
                          name={loan.borrowerName}
                          className="h-7 w-7 text-[10px] sm:h-8 sm:w-8 sm:text-[11px]"
                        />
                      )}
                      <span className="min-w-0 flex-1">
                        {!hideName && (
                          <span className="block truncate font-medium">
                            {loan.borrowerName}
                          </span>
                        )}
                        <span
                          className={
                            hideName
                              ? "font-medium"
                              : "text-[10px] text-muted sm:text-[11px]"
                          }
                        >
                          {formatDate(loan.givenOn)}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block font-semibold">
                          {formatINR(loan.monthlyInterest)}
                        </span>
                        <span className="block text-[10px] text-muted sm:text-[11px]">
                          {formatRate(loan.monthlyRate)}
                          {showBorrowerRate && loan.borrowerRate > 0
                            ? ` · they ${formatRate(loan.borrowerRate)}`
                            : ""}
                          {due ? ` · ${formatDate(due.dueOn)}` : ""}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))
            )}
          </ul>
        </section>
      )}

      {(closedOnly || closed.length > 0) && (
        <section>
          <SectionTitle icon={Archive} tone={actor.role === "viewer" ? "rose" : "soft"}>
            Closed
          </SectionTitle>
          <ul
            className={
              actor.role === "viewer"
                ? "divide-y divide-danger/10 overflow-hidden rounded-xl border border-danger/20 bg-danger-soft shadow-[0_10px_24px_-18px_rgba(141,47,47,0.35)] sm:rounded-2xl"
                : "divide-y divide-line/70 overflow-hidden rounded-xl border border-line bg-card shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)] sm:rounded-2xl"
            }
          >
            {closed.length === 0 ? (
              <li className="px-2.5 py-2 text-[11px] text-muted sm:text-xs">
                None
              </li>
            ) : (
              closed.map((loan) => (
                <li key={loan.id}>
                  <Link href={`/records/${loan.id}`} className={rowClass}>
                    <IconWell
                      icon={Archive}
                      tone={actor.role === "viewer" ? "rose" : "paper"}
                      size="sm"
                    />
                    <span className="min-w-0 flex-1">
                      {!hideName && (
                        <span className="block truncate font-medium">
                          {loan.borrowerName}
                        </span>
                      )}
                      <span
                        className={
                          hideName
                            ? "font-medium"
                            : "text-[10px] text-muted sm:text-[11px]"
                        }
                      >
                        {formatDate(loan.givenOn)}
                      </span>
                    </span>
                    <span className="shrink-0 text-muted">
                      {formatINR(loan.principal)}
                    </span>
                  </Link>
                </li>
              ))
            )}
          </ul>
        </section>
      )}
    </div>
  );
}
