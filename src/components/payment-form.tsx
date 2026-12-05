"use client";

import { useId, useRef, useState } from "react";
import { recordPayment } from "@/app/actions";
import { useBackgroundSave } from "@/components/background-save";
import type { Payment, PaymentKind } from "@/lib/ledger";
import { formatINR, isOpen } from "@/lib/format";
import { errorText, inputClass, labelClass, primaryButton, secondaryButton } from "@/components/ui";

function amountValue(amount: number) {
  return Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
}

export function PaymentForm({
  loanId,
  outstanding,
  interestDue,
  today,
  returnTo,
  onSaved,
  onFailed,
}: {
  loanId: string;
  outstanding: number;
  interestDue: { amount: number; dueOn: string } | null;
  today: string;
  returnTo?: string;
  onSaved?: (payment: Payment) => void;
  onFailed?: (id: string) => void;
}) {
  const { error, run } = useBackgroundSave();
  const [kind, setKind] = useState<PaymentKind>("interest");
  const [amount, setAmount] = useState("");
  const [paidOn, setPaidOn] = useState(today);
  const [notes, setNotes] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const kindLabel =
    kind === "interest" ? "interest" : kind === "principal" ? "overall" : "partial";

  return (
    <form
      className="space-y-4 rounded-2xl border border-line bg-paper/80 p-4"
      autoComplete="off"
      onSubmit={(event) => event.preventDefault()}
    >
      <input type="hidden" name="loanId" value={loanId} />
      {returnTo && <input type="hidden" name="returnTo" value={returnTo} />}
      <fieldset>
        <legend className={labelClass}>What did they pay?</legend>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {(
            [
              ["interest", "Interest"],
              ["principal", "Overall"],
              ["partial", "Partial"],
            ] as const
          ).map(([value, label]) => (
            <label
              key={value}
              className={`flex min-h-9 cursor-pointer touch-manipulation items-center justify-center rounded-full border px-2 py-2 text-center text-[11px] font-semibold sm:text-xs ${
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
                onChange={() => {
                  setKind(value);
                  if (value === "partial") setAmount("");
                }}
              />
              {label}
            </label>
          ))}
        </div>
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
      {error && (
        <p className={errorText} role="alert">
          {error}
        </p>
      )}
      <button
        type="button"
        className={primaryButton}
        onClick={(event) => {
          const form = event.currentTarget.form;
          if (form && !form.reportValidity()) return;
          dialogRef.current?.showModal();
        }}
      >
        Mark as paid
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        className="w-[min(20rem,calc(100vw-2rem))] rounded-3xl border border-line bg-card p-5 text-ink shadow-xl"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <h2 id={titleId} className="font-serif text-lg tracking-tight sm:text-xl">
          Mark paid
        </h2>
        <p className="mt-2 text-[11px] leading-5 text-muted sm:text-xs">
          Mark {amount ? `₹${amount} ` : "this "}
          {kindLabel} as paid?
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            className="inline-flex min-h-10 w-full touch-manipulation items-center justify-center rounded-full border border-line bg-white px-3 text-[11px] font-semibold text-ink sm:text-xs"
            onClick={() => dialogRef.current?.close()}
          >
            Cancel
          </button>
          <button
            type="button"
            className={primaryButton}
            onClick={async (event) => {
              const form = event.currentTarget.form;
              if (!form || !form.reportValidity()) return;
              const draft: Payment = {
                id: `draft-${crypto.randomUUID()}`,
                loanId,
                borrowerId: "",
                borrowerName: "",
                kind,
                amount: Number(amount),
                paidOn,
                notes: notes.trim() || null,
              };
              onSaved?.(draft);
              dialogRef.current?.close();
              const data = new FormData(form);
              const ok = await run(() => recordPayment({ error: null }, data));
              if (!ok) onFailed?.(draft.id);
              else {
                setAmount("");
                setNotes("");
              }
            }}
          >
            Confirm
          </button>
        </div>
      </dialog>
    </form>
  );
}
