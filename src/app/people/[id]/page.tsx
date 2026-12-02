import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Plus } from "lucide-react";
import { deletePerson } from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { DbError, NeonSetup } from "@/components/neon-setup";
import { Initials } from "@/components/icons";
import { Notice } from "@/components/notice";
import { PersonEditor } from "@/components/person-editor";
import { PersonLoginPanel } from "@/components/person-login-panel";
import { DuesList } from "@/components/dues-list";
import { MonthTable } from "@/components/month-table";
import { StatCard, ledgerStatIcons } from "@/components/stat-card";
import { primaryButton } from "@/components/ui";
import { ScrollToHash } from "@/components/scroll-to-hash";
import { databaseMode } from "@/lib/db";
import {
  firstQuery,
  safeErrorMessage,
} from "@/lib/format";
import { getBorrower, getPersonLedger } from "@/lib/ledger";
import { buildMonthTable, nextBill, upcomingDues } from "@/lib/months";
import { getActor, getSession } from "@/lib/session";
import { adminLoginReady, findViewerByBorrower } from "@/lib/users";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  try {
    const actor = await getSession();
    if (actor?.role === "viewer" && actor.borrowerId !== id) {
      return { title: "Finance Management" };
    }
    const person = await getBorrower(id);
    if (!person) return { title: "Finance Management" };
    return { title: `${person.name} · Finance Management` };
  } catch {
    return { title: "Finance Management" };
  }
}

export default async function PersonPage({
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
  if (actor.role === "viewer") {
    redirect("/");
  }
  const query = await searchParams;

  let ledger: Awaited<ReturnType<typeof getPersonLedger>>;
  let personLogin: Awaited<ReturnType<typeof findViewerByBorrower>> = null;
  let canCreateLogin = false;
  try {
    const [personLedger, viewer, loginReady] = await Promise.all([
      getPersonLedger(id),
      canEdit ? findViewerByBorrower(id) : Promise.resolve(null),
      canEdit ? adminLoginReady() : Promise.resolve(false),
    ]);
    ledger = personLedger;
    personLogin = viewer;
    canCreateLogin = loginReady;
  } catch (error) {
    return <DbError message={safeErrorMessage(error)} />;
  }
  if (!ledger) notFound();

  const { borrower, summary, loans, payments, today } = ledger;
  if (!summary) notFound();
  const months = buildMonthTable(loans, payments, today, "loan");
  const bill = nextBill(months.rows);

  return (
      <div>
        <ScrollToHash />
        <Link
          href="/"
          className="inline-flex min-h-8 items-center gap-1 text-[11px] font-semibold text-green sm:min-h-9 sm:text-xs"
        >
          <ArrowLeft size={14} strokeWidth={2.2} aria-hidden />
          Home
        </Link>
        <div className="mt-3 flex items-start gap-2">
          <Initials name={borrower.name} className="h-8 w-8 text-[10px] sm:h-9 sm:w-9 sm:text-[11px]" />
          <div className="min-w-0">
            <h1 className="break-words font-serif text-lg tracking-tight sm:text-xl">
              {borrower.name}
            </h1>
            {borrower.phone && (
              <p className="mt-1 text-[11px] text-muted sm:text-xs">{borrower.phone}</p>
            )}
            {borrower.notes && (
              <p className="mt-1.5 max-w-xl text-[11px] leading-5 sm:text-xs sm:leading-5">{borrower.notes}</p>
            )}
            {canEdit && (
              <PersonEditor
                id={borrower.id}
                name={borrower.name}
                phone={borrower.phone}
                notes={borrower.notes}
              />
            )}
          </div>
        </div>

        <div className="mt-5">
          <Notice
            notice={firstQuery(query.notice)}
            error={firstQuery(query.error)}
          />
        </div>

        <div className="mt-4">
          <StatCard
            eyebrow={canEdit ? "Interest each month" : "You have to pay"}
            amount={canEdit ? summary.monthlyInterest : (bill?.amount ?? 0)}
            hint={
              bill
                ? canEdit
                  ? `Next due ${bill.dueText}`
                  : `Due ${bill.dueText}`
                : !canEdit
                  ? "Nothing is due right now."
                  : undefined
            }
            stats={[
              { label: "Taken", value: summary.given, icon: ledgerStatIcons.taken },
              { label: "Returned", value: summary.returned, icon: ledgerStatIcons.returned },
              {
                label: "Have to give",
                value: summary.outstanding,
                icon: ledgerStatIcons.outstanding,
              },
              {
                label: "Interest paid",
                value: summary.interestCollected,
                icon: ledgerStatIcons.interest,
              },
            ]}
          />
        </div>

        <section id="months" className="mt-4">
          <MonthTable
            columns={months.columns}
            rows={months.rows}
            nameLabel="Record"
            canEdit={canEdit}
            showDueDates
            returnTo={`/people/${borrower.id}?notice=payment#months`}
          />
          <DuesList
            items={upcomingDues(loans, payments, today)}
            showName={false}
          />
        </section>

        {canEdit && (
          <div className="mt-6 flex flex-col gap-3">
            <Link href={`/new?person=${borrower.id}`} className={primaryButton}>
              <Plus size={18} strokeWidth={2.2} aria-hidden />
              Add new entry
            </Link>

            <PersonLoginPanel
              borrowerId={borrower.id}
              borrowerName={borrower.name}
              canCreateLogin={canCreateLogin}
              login={
                personLogin
                  ? { id: personLogin.id, username: personLogin.username }
                  : null
              }
              startOpen={
                firstQuery(query.notice) === "user" ||
                firstQuery(query.notice) === "login-updated"
              }
            />

            <ConfirmButton
              action={deletePerson}
              fields={{ id: borrower.id }}
              message={`Delete ${borrower.name} and every record?`}
              className="inline-flex min-h-9 w-full items-center justify-center rounded-full border border-line bg-white px-3 text-[11px] font-medium text-muted hover:border-danger hover:text-danger sm:min-h-10 sm:text-xs"
            >
              Delete {borrower.name}
            </ConfirmButton>
          </div>
        )}
      </div>
  );
}
