"use client";

import { useId, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { PendingLabel } from "@/components/spinner";

function DeleteSubmit() {
  const pending = useFormStatus().pending;
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="inline-flex min-h-10 w-full touch-manipulation items-center justify-center gap-2 rounded-full bg-danger px-4 py-3 text-[11px] font-semibold sm:text-xs text-white disabled:opacity-60"
    >
      {pending ? <PendingLabel>Deleting…</PendingLabel> : "Delete"}
    </button>
  );
}

export function ConfirmButton({
  action,
  fields,
  message,
  children,
  className,
}: {
  action: (formData: FormData) => void | Promise<void>;
  fields: Record<string, string>;
  message: string;
  children: ReactNode;
  className?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => dialogRef.current?.showModal()}
      >
        {children}
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        className="w-[min(22rem,calc(100vw-2rem))] rounded-3xl border border-line bg-card p-5 text-ink shadow-xl backdrop:bg-ink/45"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <form action={action} className="space-y-4">
          {Object.entries(fields).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          <h2 id={titleId} className="font-serif text-xl tracking-tight sm:text-2xl">
            Confirm
          </h2>
          <p className="text-[11px] leading-5 sm:text-xs sm:leading-5 text-muted">{message}</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className="inline-flex min-h-10 w-full touch-manipulation items-center justify-center rounded-full border border-line bg-white px-4 py-2 text-[11px] font-semibold sm:text-xs text-ink"
              onClick={() => dialogRef.current?.close()}
            >
              Keep it
            </button>
            <DeleteSubmit />
          </div>
        </form>
      </dialog>
    </>
  );
}
