"use client";

import { useState } from "react";
import { useActionState } from "react";
import { recordPayment, type ActionState } from "@/app/actions";
import { formatINR, isOpen } from "@/lib/format";
import { errorText, inputClass, labelClass, primaryButton, secondaryButton } from "@/components/ui";

const initialState: ActionState = { error: null };

function amountValue(amount: number) {
  return Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
}

export function PaymentForm({
  loanId,
  outstanding,
  interestDue,
  today,
  returnTo,
}: {
  loanId: string;
  outstanding: number;
  interestDue: { amount: number; dueOn: string } | null;
  today: string;
  returnTo?: string;
}) {
  const [state, action, pending] = useActionState(recordPayment, initialState);
  const [kind, setKind] = useState<"interest" | "principal">("interest");
  const [amount, setAmount] = useState("");
  const [paidOn, setPaidOn] = useState(today);
  const [notes, setNotes] = useState("");

  return (
    <form action={action} className="mt-5 space-y-4 rounded-2xl bg-paper p-4" autoComplete="off">
      <input type="hidden" name="loanId" value={loanId} />
      {returnTo && <input type="hidden" name="returnTo" value={returnTo} />}
      <fieldset>
        <legend className={labelClass}>What did they pay?</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(
            [
              ["interest", "Interest"],
              ["principal", "Overall"],
            ] as const
          ).map(([value, label]) => (
            <label
              key={value}
              className={`flex min-h-12 cursor-pointer touch-manipulation items-center justify-center rounded-full border px-3 py-2 text-center text-sm font-semibold ${
                kind === value
                  ? "border-green bg-green text-white"
                  : "border-line bg-white text-ink"
              }`}
            >
              <input
                className="sr-only"
                type="radio"
                name="kind"
                value={value}
                checked={kind === value}
                onChange={() => setKind(value)}
              />
              {label}
            </label>
          ))}
        </div>
        <p className="mt-2 text-sm leading-6 text-muted">
          {kind === "interest"
            ? "Marking the interest paid closes that month. The amount they still have stays the same."
            : "Overall can be the full amount or part of it. The next due dates use whatever is still out."}
        </p>
      </fieldset>
      <div className="grid gap-2 sm:flex sm:flex-wrap">
        {interestDue && interestDue.amount > 0 && (
          <button
            type="button"
            className={secondaryButton}
            onClick={() => {
              setKind("interest");
              setAmount(amountValue(interestDue.amount));
              setPaidOn(interestDue.dueOn);
            }}
          >
            Mark {formatINR(interestDue.amount)} interest paid
          </button>
        )}
        {isOpen(outstanding) && (
          <button
            type="button"
            className={secondaryButton}
            onClick={() => {
              setKind("principal");
              setAmount(amountValue(outstanding));
              setPaidOn(today);
            }}
          >
            Mark {formatINR(outstanding)} overall paid
          </button>
        )}
      </div>
      <p className="text-sm leading-6 text-muted">
        For part of the overall, choose Overall, type that amount, and mark it paid.
      </p>
      <label className={labelClass}>
        Amount (₹)
        <input
          name="amount"
          type="number"
          inputMode="decimal"
          min="0.01"
          step="0.01"
          required
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          className={inputClass}
        />
      </label>
      <label className={labelClass}>
        Date
        <input
          name="paidOn"
          type="date"
          required
          min="2000-01-01"
          max="2100-12-31"
          value={paidOn}
          onChange={(event) => setPaidOn(event.target.value)}
          className={inputClass}
        />
      </label>
      <label className={labelClass}>
        Note
        <span className="font-normal text-muted"> optional</span>
        <input
          name="notes"
          maxLength={280}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          className={inputClass}
        />
      </label>
      {state.error && (
        <p className={errorText} role="alert">
          {state.error}
        </p>
      )}
      <button className={primaryButton} disabled={pending}>
        {pending ? "Saving…" : "Mark as paid"}
      </button>
    </form>
  );
}
