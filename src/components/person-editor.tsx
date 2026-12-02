"use client";

import { useState } from "react";
import { useActionState } from "react";
import { updatePerson, type ActionState } from "@/app/actions";
import { PendingLabel } from "@/components/spinner";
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
  const [state, action, pending] = useActionState(updatePerson, initialState);
  const [nextName, setNextName] = useState(name);
  const [nextPhone, setNextPhone] = useState(phone ?? "");
  const [nextNotes, setNextNotes] = useState(notes ?? "");

  return (
    <details className="mt-3">
      <summary className="min-h-9 cursor-pointer text-[11px] font-medium sm:text-xs text-green">
        Edit name and phone
      </summary>
      <form action={action} className="mt-3 max-w-md space-y-3">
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
        {state.error && (
          <p className={errorText} role="alert">
            {state.error}
          </p>
        )}
        <button className={primaryButton} disabled={pending} aria-busy={pending}>
          {pending ? <PendingLabel>Saving…</PendingLabel> : "Save details"}
        </button>
      </form>
    </details>
  );
}
