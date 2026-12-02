"use client";

import { useActionState } from "react";
import type { ActionState } from "@/app/actions";
import { PendingLabel } from "@/components/spinner";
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
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="mt-4 space-y-4" autoComplete="off">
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
      {state.error && (
        <p className={errorText} role="alert">
          {state.error}
        </p>
      )}
      <button className={primaryButton} disabled={pending} aria-busy={pending}>
        {pending ? <PendingLabel>Saving…</PendingLabel> : submitLabel}
      </button>
    </form>
  );
}
