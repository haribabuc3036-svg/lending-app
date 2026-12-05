"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  CircleDollarSign,
  Percent,
  Wallet,
} from "lucide-react";
import { deleteLoan, deletePayment } from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { IconWell } from "@/components/icons";
import { LoanEditor } from "@/components/loan-editor";
import { PaymentForm } from "@/components/payment-form";
import {
  formatDate,
  formatINR,
  formatRate,
  isOpen,
  paymentLabel,
} from "@/lib/format";
import type { Loan, Payment } from "@/lib/ledger";
import { nextInterestDue } from "@/lib/months";

function paymentIcon(kind: Payment["kind"]) {
  if (kind === "interest") return Percent;
  if (kind === "partial") return ArrowDownLeft;
  return Wallet;
}

export function LoanCard({
  loan,
  payments,
  today,
  canEdit,
  showDetailsLink = true,
  returnTo,
}: {
  loan: Loan;
  payments: Payment[];
  today: string;
  canEdit: boolean;
  showDetailsLink?: boolean;
  returnTo?: string;
}) {
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const [drafts, setDrafts] = useState<Payment[]>([]);
  const [gone, setGone] = useState(false);
  const [patch, setPatch] = useState<Partial<Loan> | null>(null);
  const view = patch ? { ...loan, ...patch } : loan;
  const open = isOpen(view.outstanding);
  const interestDue = nextInterestDue(view, payments, today);

  useEffect(() => {
    setHiddenIds([]);
    setDrafts([]);
    setPatch(null);
  }, [
    payments,
    loan.principal,
    loan.monthlyRate,
    loan.borrowerRate,
    loan.givenOn,
    loan.notes,
    loan.outstanding,
    loan.monthlyInterest,
  ]);

  const shown = [
    ...drafts,
    ...payments.filter((payment) => !hiddenIds.includes(payment.id)),
  ];

  if (gone) return null;

  return (
    <article
      id={`loan-${loan.id}`}
      className="scroll-mt-24 overflow-hidden rounded-xl border border-line bg-card shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)] sm:rounded-2xl"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 px-2.5 pt-2.5 sm:gap-2.5 sm:px-3.5 sm:pt-3.5">
        <div className="min-w-0">
          <p className="text-[11px] text-muted sm:text-xs">
            <a href="#months" className="hover:text-green">
              {formatDate(view.givenOn)}
            </a>
          </p>
          <h2 className="mt-0.5 break-words font-serif text-base tracking-tight sm:text-lg">
            {formatINR(view.principal)}
          </h2>
          <p className="mt-0.5 text-[11px] text-muted sm:text-xs">
            at {formatRate(view.monthlyRate)} each month
            {canEdit && view.borrowerRate > 0
              ? ` · they ${formatRate(view.borrowerRate)}`
              : ""}
          </p>
          {showDetailsLink && (
            <Link
              href={`/records/${loan.id}`}
              className="mt-1 inline-flex min-h-7 items-center text-[11px] font-semibold text-green sm:min-h-8 sm:text-xs"
            >
              View details
            </Link>
          )}
        </div>
        {open ? (
          <div className="text-left sm:text-right">
            <p className="font-serif text-lg text-green sm:text-xl">
              {formatINR(view.monthlyInterest)}
            </p>
            <p className="text-[9px] uppercase tracking-[0.14em] text-muted sm:text-[10px]">
              each month
            </p>
            {interestDue && (
              <p className="mt-0.5 text-[11px] text-muted sm:text-xs">
                Due {formatDate(interestDue.dueOn)}
              </p>
            )}
          </div>
        ) : (
          <span className="rounded-full bg-paper px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-muted sm:text-[10px]">
            Settled
          </span>
        )}
      </div>

      {showDetailsLink && view.notes && (
        <p className="mt-2 px-2.5 text-[11px] leading-5 text-muted sm:px-3.5 sm:text-xs sm:leading-5">
          {view.notes}
        </p>
      )}

      <dl className="mt-2.5 grid grid-cols-2 gap-1.5 px-2.5 sm:mt-3 sm:gap-2 sm:px-3.5">
        <div className="rounded-lg bg-paper px-2 py-1.5 sm:px-2.5 sm:py-2">
          <dt className="text-[9px] uppercase tracking-[0.12em] text-muted sm:text-[10px]">Taken</dt>
          <dd className="mt-0.5 text-[11px] font-semibold sm:text-xs">{formatINR(view.principal)}</dd>
        </div>
        <div className="rounded-lg bg-paper px-2 py-1.5 sm:px-2.5 sm:py-2">
          <dt className="text-[9px] uppercase tracking-[0.12em] text-muted sm:text-[10px]">Returned</dt>
          <dd className="mt-0.5 text-[11px] font-semibold sm:text-xs">{formatINR(loan.principalPaid)}</dd>
        </div>
        <div className="rounded-lg bg-paper px-2 py-1.5 sm:px-2.5 sm:py-2">
          <dt className="text-[9px] uppercase tracking-[0.12em] text-muted sm:text-[10px]">Still out</dt>
          <dd className="mt-0.5 text-[11px] font-semibold sm:text-xs">{formatINR(view.outstanding)}</dd>
        </div>
        <div className="rounded-lg bg-paper px-2 py-1.5 sm:px-2.5 sm:py-2">
          <dt className="text-[9px] uppercase tracking-[0.12em] text-muted sm:text-[10px]">
            {canEdit ? "Interest in" : "Interest out"}
          </dt>
          <dd className="mt-0.5 text-[11px] font-semibold sm:text-xs">{formatINR(loan.interestPaid)}</dd>
        </div>
      </dl>

      {canEdit && (
        <div className="px-2.5 pt-3 sm:px-3.5">
          <PaymentForm
            loanId={loan.id}
            outstanding={view.outstanding}
            interestDue={interestDue}
            today={today}
            returnTo={returnTo}
            onSaved={(draft) => setDrafts((items) => [draft, ...items])}
            onFailed={(id) => setDrafts((items) => items.filter((item) => item.id !== id))}
          />
        </div>
      )}

      <div className="mt-3 px-2.5 pb-3 sm:px-3.5 sm:pb-3.5">
        <h3 className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold sm:text-xs">
          <IconWell icon={CircleDollarSign} tone="soft" size="sm" />
          Payments
        </h3>
        {shown.length === 0 ? (
          <p className="text-[11px] text-muted sm:text-xs">No payments on this record yet.</p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white sm:rounded-2xl">
            {shown.map((payment) => (
              <li
                key={payment.id}
                id={`payment-${payment.id}`}
                className="flex min-h-9 scroll-mt-24 items-center gap-2 px-2.5 py-2 text-[11px] sm:min-h-10 sm:gap-2.5 sm:px-3 sm:py-2.5 sm:text-xs"
              >
                <IconWell
                  icon={paymentIcon(payment.kind)}
                  tone={payment.kind === "interest" ? "copper" : "soft"}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p>
                    <span className="font-medium">{paymentLabel(payment.kind)}</span>
                    <span className="text-muted"> · {formatDate(payment.paidOn)}</span>
                  </p>
                  {payment.notes && (
                    <p className="break-words text-muted">{payment.notes}</p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="font-semibold">{formatINR(payment.amount)}</span>
                  {canEdit && !payment.id.startsWith("draft-") && (
                    <ConfirmButton
                      action={deletePayment}
                      fields={returnTo ? { id: payment.id, returnTo } : { id: payment.id }}
                      message="Remove this payment?"
                      onOptimistic={() => setHiddenIds((ids) => [...ids, payment.id])}
                      onRevert={() => setHiddenIds((ids) => ids.filter((item) => item !== payment.id))}
                      className="inline-flex min-h-8 items-center px-1.5 text-[11px] font-medium text-muted hover:text-danger sm:text-xs"
                    >
                      Remove
                    </ConfirmButton>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        {canEdit && (
          <>
            <LoanEditor
              id={loan.id}
              principal={view.principal}
              monthlyRate={view.monthlyRate}
              borrowerRate={view.borrowerRate}
              placement={view.placement}
              placementName={view.placementName}
              givenOn={view.givenOn}
              notes={view.notes}
              principalPaid={loan.principalPaid}
              returnTo={returnTo}
              onPreview={setPatch}
            />
            <ConfirmButton
              action={deleteLoan}
              fields={{ id: loan.id }}
              message="Delete this record and its payments?"
              onOptimistic={() => setGone(true)}
              onRevert={() => setGone(false)}
              className="mt-2.5 inline-flex min-h-9 items-center text-[11px] font-medium text-muted hover:text-danger sm:text-xs"
            >
              Delete this record
            </ConfirmButton>
          </>
        )}
      </div>
    </article>
  );
}
