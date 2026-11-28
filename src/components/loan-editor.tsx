"use client";

import { useState } from "react";
import { useActionState } from "react";
import { updateLoan, type ActionState } from "@/app/actions";
import { errorText, inputClass, labelClass, primaryButton } from "@/components/ui";

const initialState: ActionState = { error: null };

export function LoanEditor({
  id,
  principal,
  monthlyRate,
  givenOn,
  notes,
  returnTo,
}: {
  id: string;
  principal: number;
  monthlyRate: number;
  givenOn: string;
  notes: string | null;
  returnTo?: string;
}) {
  const [state, action, pending] = useActionState(updateLoan, initialState);
  const [amount, setAmount] = useState(String(principal));
  const [rate, setRate] = useState(String(monthlyRate));
  const [date, setDate] = useState(givenOn);
  const [note, setNote] = useState(notes ?? "");

  return (
    <details className="mt-4">
      <summary className="min-h-11 cursor-pointer text-sm font-medium text-green">
        Edit this record
      </summary>
      <form action={action} className="mt-3 space-y-3">
        <input type="hidden" name="id" value={id} />
        {returnTo && <input type="hidden" name="returnTo" value={returnTo} />}
        <label className={labelClass}>
          Amount you gave (₹)
          <input
            name="principal"
            type="number"
            min="0.01"
            step="0.01"
            required
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Interest each month (%)
          <input
            name="monthlyRate"
            type="number"
            min="0"
            max="100"
            step="0.001"
            required
            value={rate}
            onChange={(event) => setRate(event.target.value)}
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Date
          <input
            name="givenOn"
            type="date"
            required
            min="2000-01-01"
            max="2100-12-31"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Note
          <textarea
            name="notes"
            rows={2}
            maxLength={280}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            className={inputClass}
          />
        </label>
        {state.error && (
          <p className={errorText} role="alert">
            {state.error}
          </p>
        )}
        <button className={primaryButton} disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </button>
      </form>
    </details>
  );
}
