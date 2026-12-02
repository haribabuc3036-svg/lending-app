"use client";

import { useActionState } from "react";
import { login, type ActionState } from "@/app/actions";
import { PendingLabel } from "@/components/spinner";
import { errorText, inputClass, labelClass, primaryButton } from "@/components/ui";

const initialState: ActionState = { error: null };

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(login, initialState);

  return (
    <form action={action} className="mt-5 space-y-4">
      <input type="hidden" name="next" value={next} />
      <label className={labelClass}>
        Username
        <input
          name="username"
          required
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          autoComplete="username"
          className={inputClass}
        />
      </label>
      <label className={labelClass}>
        Password
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className={inputClass}
        />
      </label>
      {state.error && (
        <p className={errorText} role="alert">
          {state.error}
        </p>
      )}
      <button className={primaryButton} disabled={pending} aria-busy={pending}>
        {pending ? <PendingLabel>Signing in…</PendingLabel> : "Login"}
      </button>
    </form>
  );
}
