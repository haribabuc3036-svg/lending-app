"use client";

import { useState } from "react";
import type { ActionState } from "@/app/actions";
import { isNextRedirect, useBackgroundSave } from "@/components/background-save";
import { errorText, inputClass, labelClass, primaryButton } from "@/components/ui";

const initialState: ActionState = { error: null };

export function CredentialForm({
  action,
  submitLabel,
  hidden,
  defaultUsername = "",
  passwordRequired = true,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  submitLabel: string;
  hidden?: Record<string, string>;
  defaultUsername?: string;
  passwordRequired?: boolean;
}) {
  const { error, run } = useBackgroundSave();
  const [saving, setSaving] = useState(false);

  return (
    <>
    {saving && <p className="mt-4 text-[11px] text-muted sm:text-xs">Saving login…</p>}
    <form
      className={`mt-4 space-y-4 ${saving ? "hidden" : ""}`}
      autoComplete="off"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        if (!form.reportValidity()) return;
        setSaving(true);
        try {
          const ok = await run(() => action(initialState, new FormData(form)));
          if (!ok) setSaving(false);
        } catch (caught) {
          if (isNextRedirect(caught)) throw caught;
          setSaving(false);
        }
      }}
    >
      {hidden &&
        Object.entries(hidden).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
      <label className={labelClass}>
        Username
        <input
          name="username"
          required
          defaultValue={defaultUsername}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          autoComplete="username"
          className={inputClass}
        />
      </label>
      <label className={labelClass}>
        Password
        {!passwordRequired && (
          <span className="font-normal text-muted"> leave blank to keep the current one</span>
        )}
        <input
          name="password"
          type="password"
          required={passwordRequired}
          autoComplete="new-password"
          className={inputClass}
        />
      </label>
      <label className={labelClass}>
        Repeat password
        <input
          name="confirm"
          type="password"
          required={passwordRequired}
          autoComplete="new-password"
          className={inputClass}
        />
      </label>
      {error && (
        <p className={errorText} role="alert">
          {error}
        </p>
      )}
      <button className={primaryButton}>{submitLabel}</button>
    </form>
    </>
  );
}
