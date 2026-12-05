"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import type { ActionState } from "@/app/actions";
import { isNextRedirect, useBackgroundSave } from "@/components/background-save";

export function ConfirmButton({
  action,
  fields,
  message,
  children,
  className,
  onOptimistic,
  onRevert,
}: {
  action: (formData: FormData) => Promise<ActionState | void> | ActionState | void;
  fields: Record<string, string>;
  message: string;
  children: ReactNode;
  className?: string;
  onOptimistic?: () => void;
  onRevert?: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { error, run } = useBackgroundSave();
  const [localError, setLocalError] = useState<string | null>(null);
  const shownError = localError || error;

  async function confirm() {
    dialogRef.current?.close();
    setLocalError(null);
    onOptimistic?.();
    const data = new FormData();
    for (const [name, value] of Object.entries(fields)) data.set(name, value);
    try {
      const ok = await run(() => Promise.resolve(action(data)));
      if (!ok) onRevert?.();
    } catch (caught) {
      if (isNextRedirect(caught)) throw caught;
      onRevert?.();
      setLocalError("Could not save. Try again.");
    }
  }

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => dialogRef.current?.showModal()}
      >
        {children}
      </button>
      {shownError && (
        <p className="mt-1 text-[11px] text-danger sm:text-xs" role="alert">
          {shownError}
        </p>
      )}
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        className="w-[min(22rem,calc(100vw-2rem))] rounded-3xl border border-line bg-card p-5 text-ink shadow-xl backdrop:bg-ink/45"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="space-y-4">
          <h2 id={titleId} className="font-serif text-xl tracking-tight sm:text-2xl">
            Confirm
          </h2>
          <p className="text-[11px] leading-5 text-muted sm:text-xs sm:leading-5">{message}</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className="inline-flex min-h-10 w-full touch-manipulation items-center justify-center rounded-full border border-line bg-white px-4 py-2 text-[11px] font-semibold text-ink sm:text-xs"
              onClick={() => dialogRef.current?.close()}
            >
              Keep it
            </button>
            <button
              type="button"
              onClick={confirm}
              className="inline-flex min-h-10 w-full touch-manipulation items-center justify-center gap-2 rounded-full bg-danger px-4 py-3 text-[11px] font-semibold text-white sm:text-xs"
            >
              Delete
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
