"use client";

import { useId, useRef } from "react";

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
  children: React.ReactNode;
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
          <h2 id={titleId} className="font-serif text-2xl tracking-tight">
            Confirm
          </h2>
          <p className="text-sm leading-6 text-muted">{message}</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className="inline-flex min-h-12 w-full touch-manipulation items-center justify-center rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-ink"
              onClick={() => dialogRef.current?.close()}
            >
              Keep it
            </button>
            <button
              type="submit"
              className="inline-flex min-h-12 w-full touch-manipulation items-center justify-center rounded-full bg-danger px-4 py-3 text-sm font-semibold text-white"
            >
              Delete
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
