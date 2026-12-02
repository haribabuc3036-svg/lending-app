import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";

export function Spinner({
  size = 16,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <Loader2
      size={size}
      strokeWidth={2.3}
      className={`animate-spin ${className}`}
      aria-hidden
    />
  );
}

export function PageLoader({ label = "Loading…" }: { label?: string }) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-3 py-16"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-green/10 text-green shadow-[0_10px_24px_-16px_rgba(14,107,79,0.55)]">
        <Spinner size={22} />
      </span>
      <p className="text-[11px] text-muted sm:text-xs">{label}</p>
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function PendingLabel({ children }: { children: ReactNode }) {
  return (
    <>
      <Spinner size={16} className="shrink-0" />
      <span>{children}</span>
    </>
  );
}
