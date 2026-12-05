"use client";

import { useState } from "react";
import { deletePerson, updatePerson, type ActionState } from "@/app/actions";
import { useBackgroundSave } from "@/components/background-save";
import { ConfirmButton } from "@/components/confirm-button";
import { errorText, inputClass, labelClass, primaryButton } from "@/components/ui";

const initialState: ActionState = { error: null };

export function PersonEditor({
  id,
  name,
  phone,
  notes,
}: {
  id: string;
  name: string;
  phone: string | null;
  notes: string | null;
}) {
  const { error, run } = useBackgroundSave();
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState({ name, phone, notes });
  const [nextName, setNextName] = useState(name);
  const [nextPhone, setNextPhone] = useState(phone ?? "");
  const [nextNotes, setNextNotes] = useState(notes ?? "");

  return (
    <div className="min-w-0">
      <h1 className="break-words font-serif text-lg tracking-tight sm:text-xl">{shown.name}</h1>
      {shown.phone && (
        <p className="mt-1 text-[11px] text-muted sm:text-xs">{shown.phone}</p>
      )}
      {shown.notes && (
        <p className="mt-1.5 max-w-xl text-[11px] leading-5 sm:text-xs sm:leading-5">{shown.notes}</p>
      )}
      <details
        className="mt-3"
        open={open}
        onToggle={(event) => setOpen(event.currentTarget.open)}
      >
        <summary className="min-h-9 cursor-pointer text-[11px] font-medium text-green sm:text-xs">
          Edit name and phone
        </summary>
        <form
          className="mt-3 max-w-md space-y-3"
          onSubmit={async (event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const previous = shown;
            const next = {
              name: nextName.trim(),
              phone: nextPhone.trim() || null,
              notes: nextNotes.trim() || null,
            };
            setShown(next);
            setOpen(false);
            const ok = await run(() => updatePerson(initialState, new FormData(form)));
            if (!ok) {
              setShown(previous);
              setOpen(true);
            }
          }}
        >
          <input type="hidden" name="id" value={id} />
          <label className={labelClass}>
            Name
            <input
              name="name"
              required
              maxLength={80}
              value={nextName}
              onChange={(event) => setNextName(event.target.value)}
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Phone
            <input
              name="phone"
              maxLength={20}
              value={nextPhone}
              onChange={(event) => setNextPhone(event.target.value)}
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Note
            <textarea
              name="notes"
              rows={2}
              maxLength={280}
              value={nextNotes}
              onChange={(event) => setNextNotes(event.target.value)}
              className={inputClass}
            />
          </label>
          {error && (
            <p className={errorText} role="alert">
              {error}
            </p>
          )}
          <button className={primaryButton}>Save details</button>
        </form>
      </details>
    </div>
  );
}

export function DeletePersonButton({ id, name }: { id: string; name: string }) {
  const [gone, setGone] = useState(false);
  if (gone) {
    return <p className="text-[11px] text-muted sm:text-xs">Removing {name}…</p>;
  }
  return (
    <ConfirmButton
      action={deletePerson}
      fields={{ id }}
      message={`Delete ${name} and every record?`}
      onOptimistic={() => setGone(true)}
      onRevert={() => setGone(false)}
      className="inline-flex min-h-9 w-full items-center justify-center rounded-full border border-line bg-white px-3 text-[11px] font-medium text-muted hover:border-danger hover:text-danger sm:min-h-10 sm:text-xs"
    >
      Delete {name}
    </ConfirmButton>
  );
}
