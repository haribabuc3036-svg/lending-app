"use client";

import { useActionState, useState } from "react";
import { MapPinned, NotebookPen } from "lucide-react";
import { updateLoanPlacement, type ActionState } from "@/app/actions";
import { IconWell } from "@/components/icons";
import { PendingLabel } from "@/components/spinner";
import {
  errorText,
  inputClass,
  labelClass,
  primaryButton,
  secondaryButton,
} from "@/components/ui";
import { formatRate, placementLabel } from "@/lib/format";

const initialState: ActionState = { error: null };

export function PlacementForm({
  id,
  placement,
  placementName,
  borrowerRate,
  canEdit,
  returnTo,
}: {
  id: string;
  placement: "self" | "other" | null;
  placementName: string | null;
  borrowerRate: number;
  canEdit: boolean;
  returnTo?: string;
}) {
  const [state, action, pending] = useActionState(updateLoanPlacement, initialState);
  const [editing, setEditing] = useState(false);
  const [choice, setChoice] = useState(placement ?? "");
  const [name, setName] = useState(placementName ?? "");
  const [rate, setRate] = useState(borrowerRate > 0 ? String(borrowerRate) : "");
  const where = placementLabel(placement, placementName);
  const hasSaved = Boolean(where) || borrowerRate > 0;

  function startEditing() {
    setChoice(placement ?? "");
    setName(placementName ?? "");
    setRate(borrowerRate > 0 ? String(borrowerRate) : "");
    setEditing(true);
  }

  function cancelEditing() {
    setChoice(placement ?? "");
    setName(placementName ?? "");
    setRate(borrowerRate > 0 ? String(borrowerRate) : "");
    setEditing(false);
  }

  if (!hasSaved && !editing) {
    if (!canEdit) return null;
    return (
      <button
        type="button"
        onClick={startEditing}
        className="inline-flex min-h-9 items-center gap-2 text-[11px] font-semibold sm:text-xs text-green"
      >
        <IconWell icon={MapPinned} tone="soft" size="sm" />
        Add where this money went
      </button>
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-card shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)]">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <h2 className="flex items-center gap-2 text-[11px] font-semibold sm:text-xs">
          <IconWell icon={MapPinned} tone="soft" size="sm" />
          Where this money went
        </h2>
        {canEdit && !editing && (
          <button
            type="button"
            onClick={startEditing}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold sm:text-xs text-green hover:bg-green/10"
          >
            <NotebookPen size={15} strokeWidth={2.2} aria-hidden />
            Edit
          </button>
        )}
      </div>

      {!editing && (
        <div className="space-y-1.5 px-3 py-2.5 text-[11px] sm:text-xs">
          {where && <p className="font-medium">{where}</p>}
          {borrowerRate > 0 && (
            <p className="text-muted">{formatRate(borrowerRate)} each month</p>
          )}
        </div>
      )}

      {canEdit && editing && (
        <form action={action} className="space-y-3 px-4 py-3" autoComplete="off">
          <input type="hidden" name="id" value={id} />
          {returnTo && <input type="hidden" name="returnTo" value={returnTo} />}
          <fieldset>
            <legend className={labelClass}>For</legend>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {(
                [
                  ["self", "Self"],
                  ["other", "Someone else"],
                ] as const
              ).map(([value, label]) => (
                <label
                  key={value}
                  className={`flex min-h-9 cursor-pointer touch-manipulation items-center justify-center rounded-full border px-3 text-[11px] font-semibold sm:text-xs ${
                    choice === value
                      ? "border-green bg-green text-white"
                      : "border-line bg-white text-ink"
                  }`}
                >
                  <input
                    className="sr-only"
                    type="radio"
                    name="placement"
                    value={value}
                    checked={choice === value}
                    onChange={() => setChoice(value)}
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          {choice === "other" && (
            <label className={labelClass}>
              Name
              <input
                name="placementName"
                required
                maxLength={80}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className={inputClass}
              />
            </label>
          )}
          <label className={labelClass}>
            Interest each month (%)
            <span className="font-normal text-muted"> optional</span>
            <input
              name="borrowerRate"
              type="number"
              inputMode="decimal"
              min="0"
              max="100"
              step="0.001"
              value={rate}
              onChange={(event) => setRate(event.target.value)}
              className={inputClass}
            />
          </label>
          {state.error && (
            <p className={errorText} role="alert">
              {state.error}
            </p>
          )}
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              className={primaryButton}
              disabled={pending || !choice}
              aria-busy={pending}
            >
              {pending ? <PendingLabel>Saving…</PendingLabel> : "Save"}
            </button>
            <button type="button" className={secondaryButton} onClick={cancelEditing}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
