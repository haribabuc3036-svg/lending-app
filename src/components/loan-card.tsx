import Link from "next/link";
import { deleteLoan, deletePayment } from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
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
      className="scroll-mt-24 rounded-3xl border border-line bg-card p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-muted">
            <a href="#months" className="hover:text-green">
              {formatDate(loan.givenOn)}
            </a>
          </p>
          <h2 className="mt-1 break-words font-serif text-3xl tracking-tight">
            {formatINR(loan.principal)}
          </h2>
          <p className="mt-1 text-sm text-muted">
            at {formatRate(loan.monthlyRate)} each month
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
              <p className="mt-1 text-sm text-muted">Due {formatDate(interestDue.dueOn)}</p>
            )}
          </div>
        ) : (
          <span className="rounded-full bg-paper px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
            Settled
          </span>
        )}
      </div>

      <p className="mt-3 break-words text-sm text-muted">
        {open
          ? `${formatINR(loan.outstanding)} × ${formatRate(loan.monthlyRate)} = ${formatINR(loan.monthlyInterest)} each month`
          : "Settled. The full amount has been returned."}
      </p>
      {!canEdit && interestDue && (
        <p className="mt-2 text-sm font-medium">
          You have to pay {formatINR(interestDue.amount)} by {formatDate(interestDue.dueOn)}.
        </p>
      )}
      {loan.notes && <p className="mt-2 text-sm">{loan.notes}</p>}

      <dl className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-xs uppercase tracking-[0.12em] text-muted">Given</dt>
          <dd className="text-right font-medium">{formatINR(loan.principal)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-xs uppercase tracking-[0.12em] text-muted">Returned</dt>
          <dd className="text-right font-medium">{formatINR(loan.principalPaid)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-xs uppercase tracking-[0.12em] text-muted">Still out</dt>
          <dd className="text-right font-medium">{formatINR(loan.outstanding)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-xs uppercase tracking-[0.12em] text-muted">Interest in</dt>
          <dd className="text-right font-medium">{formatINR(loan.interestPaid)}</dd>
        </div>
      </dl>

      {canEdit && (
        <PaymentForm
          loanId={loan.id}
          outstanding={loan.outstanding}
          interestDue={interestDue}
          today={today}
          returnTo={returnTo}
        />
      )}

      <div className="mt-4">
        <h3 className="text-sm font-semibold">Payments</h3>
        {payments.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No payments on this record yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line">
            {payments.map((payment) => (
              <li
                key={payment.id}
                id={`payment-${payment.id}`}
                className="flex scroll-mt-24 flex-col gap-2 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p>
                    <span className="font-medium">{paymentLabel(payment.kind)}</span>
                    <span className="text-muted"> · {formatDate(payment.paidOn)}</span>
                  </p>
                  {payment.notes && (
                    <p className="break-words text-muted">{payment.notes}</p>
                  )}
                </div>
                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <span className="font-medium">{formatINR(payment.amount)}</span>
                  {canEdit && (
                    <ConfirmButton
                      action={deletePayment}
                      fields={returnTo ? { id: payment.id, returnTo } : { id: payment.id }}
                      message="Remove this payment?"
                      className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-muted hover:text-danger"
                    >
                      Remove
                    </ConfirmButton>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {canEdit && (
        <>
          <LoanEditor
            id={loan.id}
            principal={loan.principal}
            monthlyRate={loan.monthlyRate}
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
    </article>
  );
}
