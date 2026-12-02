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
  const open = isOpen(loan.outstanding);
  const interestDue = nextInterestDue(loan, payments, today);

  return (
    <article
      id={`loan-${loan.id}`}
      className="scroll-mt-24 overflow-hidden rounded-2xl border border-line bg-card shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
        <div className="min-w-0">
          <p className="text-sm text-muted">
            <a href="#months" className="hover:text-green">
              {formatDate(loan.givenOn)}
            </a>
          </p>
          <h2 className="mt-1 break-words font-serif text-xl tracking-tight">
            {formatINR(loan.principal)}
          </h2>
          <p className="mt-1 text-sm text-muted">
            at {formatRate(loan.monthlyRate)} each month
            {canEdit && loan.borrowerRate > 0
              ? ` · they ${formatRate(loan.borrowerRate)}`
              : ""}
          </p>
          {showDetailsLink && (
            <Link
              href={`/records/${loan.id}`}
              className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-green"
            >
              View details
            </Link>
          )}
        </div>
        {open ? (
          <div className="text-left sm:text-right">
            <p className="font-serif text-2xl text-green">
              {formatINR(loan.monthlyInterest)}
            </p>
            <p className="text-xs uppercase tracking-[0.14em] text-muted">
              each month
            </p>
            {interestDue && (
              <p className="mt-1 text-sm text-muted">
                Due {formatDate(interestDue.dueOn)}
              </p>
            )}
          </div>
        ) : (
          <span className="rounded-full bg-paper px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
            Settled
          </span>
        )}
      </div>

      {showDetailsLink && loan.notes && (
        <p className="mt-3 px-4 text-sm leading-6 text-muted sm:px-5">{loan.notes}</p>
      )}

      <dl className="mt-4 grid grid-cols-2 gap-2 px-4 sm:px-5">
        <div className="rounded-xl bg-paper px-3 py-2.5">
          <dt className="text-[11px] uppercase tracking-[0.12em] text-muted">Taken</dt>
          <dd className="mt-1 font-semibold">{formatINR(loan.principal)}</dd>
        </div>
        <div className="rounded-xl bg-paper px-3 py-2.5">
          <dt className="text-[11px] uppercase tracking-[0.12em] text-muted">Returned</dt>
          <dd className="mt-1 font-semibold">{formatINR(loan.principalPaid)}</dd>
        </div>
        <div className="rounded-xl bg-paper px-3 py-2.5">
          <dt className="text-[11px] uppercase tracking-[0.12em] text-muted">Still out</dt>
          <dd className="mt-1 font-semibold">{formatINR(loan.outstanding)}</dd>
        </div>
        <div className="rounded-xl bg-paper px-3 py-2.5">
          <dt className="text-[11px] uppercase tracking-[0.12em] text-muted">
            {canEdit ? "Interest in" : "Interest out"}
          </dt>
          <dd className="mt-1 font-semibold">{formatINR(loan.interestPaid)}</dd>
        </div>
      </dl>

      {canEdit && (
        <div className="px-4 pt-4 sm:px-5">
          <PaymentForm
            loanId={loan.id}
            outstanding={loan.outstanding}
            interestDue={interestDue}
            today={today}
            returnTo={returnTo}
          />
        </div>
      )}

      <div className="mt-4 px-4 pb-4 sm:px-5 sm:pb-5">
        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
          <IconWell icon={CircleDollarSign} tone="soft" size="sm" />
          Payments
        </h3>
        {payments.length === 0 ? (
          <p className="text-sm text-muted">No payments on this record yet.</p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
            {payments.map((payment) => (
              <li
                key={payment.id}
                id={`payment-${payment.id}`}
                className="flex min-h-12 scroll-mt-24 items-center gap-3 px-3 py-3.5 text-sm"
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
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-semibold">{formatINR(payment.amount)}</span>
                  {canEdit && (
                    <ConfirmButton
                      action={deletePayment}
                      fields={returnTo ? { id: payment.id, returnTo } : { id: payment.id }}
                      message="Remove this payment?"
                      className="inline-flex min-h-10 items-center px-2 text-sm font-medium text-muted hover:text-danger"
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
              principal={loan.principal}
              monthlyRate={loan.monthlyRate}
              borrowerRate={loan.borrowerRate}
              placement={loan.placement}
              placementName={loan.placementName}
              givenOn={loan.givenOn}
              notes={loan.notes}
              returnTo={returnTo}
            />
            <ConfirmButton
              action={deleteLoan}
              fields={{ id: loan.id }}
              message="Delete this record and its payments?"
              className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-muted hover:text-danger"
            >
              Delete this record
            </ConfirmButton>
          </>
        )}
      </div>
    </article>
  );
}
