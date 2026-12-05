"use client";

import { useEffect, useState } from "react";
import { MapPinned, NotebookPen } from "lucide-react";
import { updateLoanPlacement, type ActionState } from "@/app/actions";
import { useBackgroundSave } from "@/components/background-save";
import { IconWell } from "@/components/icons";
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
  const { error, run } = useBackgroundSave();
  const [editing, setEditing] = useState(false);
  const [shown, setShown] = useState({ placement, placementName, borrowerRate });

  useEffect(() => {
    setShown({ placement, placementName, borrowerRate });
  }, [placement, placementName, borrowerRate]);
  const [choice, setChoice] = useState(placement ?? "");
  const [name, setName] = useState(placementName ?? "");
  const [rate, setRate] = useState(borrowerRate > 0 ? String(borrowerRate) : "");
  const where = placementLabel(shown.placement, shown.placementName);
  const hasSaved = Boolean(where) || shown.borrowerRate > 0;

  function startEditing() {
    setChoice(shown.placement ?? "");
    setName(shown.placementName ?? "");
    setRate(shown.borrowerRate > 0 ? String(shown.borrowerRate) : "");
    setEditing(true);
  }

  function cancelEditing() {
    setChoice(shown.placement ?? "");
    setName(shown.placementName ?? "");
    setRate(shown.borrowerRate > 0 ? String(shown.borrowerRate) : "");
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
          {shown.borrowerRate > 0 && (
            <p className="text-muted">{formatRate(shown.borrowerRate)} each month</p>
          )}
        </div>
      )}

      {canEdit && editing && (
        <form
          className="space-y-3 px-4 py-3"
          autoComplete="off"
          onSubmit={async (event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const previous = shown;
            const nextPlacement: "self" | "other" | null =
              choice === "other" ? "other" : choice === "self" ? "self" : null;
            const next: {
              placement: "self" | "other" | null;
              placementName: string | null;
              borrowerRate: number;
            } = {
              placement: nextPlacement,
              placementName: nextPlacement === "other" ? name.trim() || null : null,
              borrowerRate: rate.trim() ? Number(rate) : 0,
            };
            setShown(next);
            setEditing(false);
            const ok = await run(() => updateLoanPlacement(initialState, new FormData(form)));
            if (!ok) {
              setShown(previous);
              setEditing(true);
            }
          }}
        >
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
          {error && (
            <p className={errorText} role="alert">
              {error}
            </p>
          )}
          <div className="flex flex-col gap-2 sm:flex-row">
            <button className={primaryButton} disabled={!choice}>
              Save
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
