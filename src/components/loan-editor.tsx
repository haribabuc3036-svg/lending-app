"use client";

import { useState } from "react";
import { updateLoan, type ActionState } from "@/app/actions";
import { useBackgroundSave } from "@/components/background-save";
import { errorText, inputClass, labelClass, primaryButton } from "@/components/ui";
import { monthlyInterest } from "@/lib/format";

const initialState: ActionState = { error: null };

export function LoanEditor({
  id,
  principal,
  monthlyRate,
  borrowerRate,
  placement,
  placementName,
  givenOn,
  notes,
  principalPaid,
  returnTo,
  onPreview,
}: {
  id: string;
  principal: number;
  monthlyRate: number;
  borrowerRate: number;
  placement: "self" | "other" | null;
  placementName: string | null;
  givenOn: string;
  notes: string | null;
  principalPaid: number;
  returnTo?: string;
  onPreview?: (patch: {
    principal: number;
    monthlyRate: number;
    borrowerRate: number;
    placement: "self" | "other" | null;
    placementName: string | null;
    givenOn: string;
    notes: string | null;
    outstanding: number;
    monthlyInterest: number;
  } | null) => void;
}) {
  const { error, run } = useBackgroundSave();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(String(principal));
  const [rate, setRate] = useState(String(monthlyRate));
  const [theirRate, setTheirRate] = useState(borrowerRate > 0 ? String(borrowerRate) : "");
  const [where, setWhere] = useState(placement ?? "");
  const [whereName, setWhereName] = useState(placementName ?? "");
  const [date, setDate] = useState(givenOn);
  const [note, setNote] = useState(notes ?? "");

  return (
    <details
      className="mt-4"
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="min-h-9 cursor-pointer text-[11px] font-medium sm:text-xs text-green">
        Edit this record
      </summary>
      <form
        className="mt-3 space-y-3"
        onSubmit={async (event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const nextPrincipal = Number(amount);
          const nextRate = Number(rate);
          const nextBorrowerRate = theirRate.trim() ? Number(theirRate) : 0;
          const nextPlacement = where === "self" || where === "other" ? where : null;
          const outstanding = Math.max(0, nextPrincipal - principalPaid);
          onPreview?.({
            principal: nextPrincipal,
            monthlyRate: nextRate,
            borrowerRate: nextBorrowerRate,
            placement: nextPlacement,
            placementName: nextPlacement === "other" ? whereName.trim() || null : null,
            givenOn: date,
            notes: note.trim() || null,
            outstanding,
            monthlyInterest: monthlyInterest(outstanding, nextRate),
          });
          setOpen(false);
          const ok = await run(() => updateLoan(initialState, new FormData(form)));
          if (!ok) {
            onPreview?.(null);
            setOpen(true);
          }
        }}
      >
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
          Their interest each month (%)
          <span className="font-normal text-muted"> optional</span>
          <input
            name="borrowerRate"
            type="number"
            min="0"
            max="100"
            step="0.001"
            value={theirRate}
            onChange={(event) => setTheirRate(event.target.value)}
            className={inputClass}
          />
        </label>
        <fieldset>
          <legend className={labelClass}>They used it for</legend>
          <div className="mt-1 grid grid-cols-2 gap-2">
            {(
              [
                ["self", "Self"],
                ["other", "Someone else"],
              ] as const
            ).map(([value, label]) => (
              <label
                key={value}
                className={`flex min-h-9 cursor-pointer touch-manipulation items-center justify-center rounded-full border px-3 text-[11px] font-semibold sm:text-xs ${
                  where === value
                    ? "border-green bg-green text-white"
                    : "border-line bg-white text-ink"
                }`}
              >
                <input
                  className="sr-only"
                  type="radio"
                  name="placement"
                  value={value}
                  checked={where === value}
                  onChange={() => setWhere(value)}
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        {where === "other" && (
          <label className={labelClass}>
            Name
            <input
              name="placementName"
              required
              maxLength={80}
              value={whereName}
              onChange={(event) => setWhereName(event.target.value)}
              className={inputClass}
            />
          </label>
        )}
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
        {error && (
          <p className={errorText} role="alert">
            {error}
          </p>
        )}
        <button className={primaryButton}>Save changes</button>
      </form>
    </details>
  );
}
