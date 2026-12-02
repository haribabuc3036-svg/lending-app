"use client";

import { useActionState, useState } from "react";
import { NotebookPen, StickyNote } from "lucide-react";
import {
  deleteLoanBorrowerNotes,
  deleteLoanNotes,
  updateLoanBorrowerNotes,
  updateLoanNotes,
  type ActionState,
} from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { IconWell } from "@/components/icons";
import { PendingLabel } from "@/components/spinner";
import { errorText, inputClass, labelClass, primaryButton, secondaryButton } from "@/components/ui";

const initialState: ActionState = { error: null };

export function NoteForm({
  id,
  notes,
  canEdit,
  returnTo,
  kind = "admin",
  asOwner = false,
}: {
  id: string;
  notes: string | null;
  canEdit: boolean;
  returnTo?: string;
  kind?: "admin" | "borrower";
  asOwner?: boolean;
}) {
  const actionFn = kind === "borrower" ? updateLoanBorrowerNotes : updateLoanNotes;
  const deleteAction = kind === "borrower" ? deleteLoanBorrowerNotes : deleteLoanNotes;
  const [state, action, pending] = useActionState(actionFn, initialState);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(notes ?? "");
  const title =
    kind === "borrower" ? (asOwner ? "Your note" : "Their note") : "Note";
  const addLabel =
    kind === "borrower"
      ? asOwner
        ? "Add your note"
        : "Add their note"
      : "Add note";
  const placeholder =
    kind === "borrower"
      ? asOwner
        ? "Optional note for yourself on this record"
        : "Optional note about where this money went"
      : "Optional note about this record";

  if (!notes && !editing) {
    if (!canEdit) return null;
    return (
      <button
        type="button"
        onClick={() => {
          setValue("");
          setEditing(true);
        }}
        className="mt-3 inline-flex min-h-9 items-center gap-2 text-[11px] font-semibold sm:text-xs text-green"
      >
        <IconWell icon={StickyNote} tone="copper" size="sm" />
        {addLabel}
      </button>
    );
  }

  return (
    <section className="mt-3 overflow-hidden rounded-2xl border border-line bg-card shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)]">
      <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
        <h2 className="flex items-center gap-2 text-[11px] font-semibold sm:text-xs">
          <IconWell icon={StickyNote} tone="copper" size="sm" />
          {title}
        </h2>
        {canEdit && !editing && notes && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setValue(notes);
                setEditing(true);
              }}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold sm:text-xs text-green hover:bg-green/10"
            >
              <NotebookPen size={15} strokeWidth={2.2} aria-hidden />
              Edit
            </button>
            <ConfirmButton
              action={deleteAction}
              fields={
                returnTo
                  ? { id, returnTo }
                  : { id }
              }
              message="Delete this note?"
              className="inline-flex min-h-9 items-center rounded-full px-3 text-[11px] font-medium sm:text-xs text-muted hover:text-danger"
            >
              Delete
            </ConfirmButton>
          </div>
        )}
      </div>

      {!editing && notes && (
        <p className="whitespace-pre-wrap px-3 py-2.5 text-[11px] leading-5 sm:text-xs sm:leading-5">{notes}</p>
      )}

      {canEdit && editing && (
        <form action={action} className="space-y-3 px-4 py-3">
          <input type="hidden" name="id" value={id} />
          {returnTo && <input type="hidden" name="returnTo" value={returnTo} />}
          <label className={labelClass}>
            {notes ? "Edit note" : "Add a note"}
            <textarea
              name="notes"
              rows={3}
              maxLength={280}
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder={placeholder}
              className={inputClass}
              autoFocus
            />
          </label>
          {state.error && (
            <p className={errorText} role="alert">
              {state.error}
            </p>
          )}
          <div className="flex flex-col gap-2 sm:flex-row">
            <button className={primaryButton} disabled={pending} aria-busy={pending}>
              {pending ? (
                <PendingLabel>Saving…</PendingLabel>
              ) : notes ? (
                "Save note"
              ) : (
                "Add note"
              )}
            </button>
            <button
              type="button"
              className={secondaryButton}
              onClick={() => {
                setValue(notes ?? "");
                setEditing(false);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
