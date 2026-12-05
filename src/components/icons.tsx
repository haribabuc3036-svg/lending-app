import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

const tones = {
  green: "bg-green/10 text-green",
  copper: "bg-copper-soft text-copper",
  paper: "bg-paper text-muted",
  white: "bg-white/15 text-white",
  soft: "bg-[#e8f4ef] text-green-deep",
  rose: "bg-danger/15 text-danger",
} as const;

export function IconWell({
  icon: Icon,
  tone = "green",
  size = "md",
  className = "",
}: {
  icon: LucideIcon;
  tone?: keyof typeof tones;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const box =
    size === "sm"
      ? "h-6 w-6 rounded-md sm:h-7 sm:w-7 sm:rounded-lg"
      : size === "lg"
        ? "h-8 w-8 rounded-xl sm:h-10 sm:w-10 sm:rounded-2xl"
        : "h-7 w-7 rounded-lg sm:h-8 sm:w-8 sm:rounded-xl";
  const glyph = size === "sm" ? 12 : size === "lg" ? 16 : 14;
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center ${box} ${tones[tone]} ${className}`}
      aria-hidden
    >
      <Icon size={glyph} strokeWidth={2.1} />
    </span>
  );
}

export function Initials({ name, className = "" }: { name: string; className?: string }) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = (parts[0]?.[0] ?? "?") + (parts[1]?.[0] ?? "");
  return (
    <span
      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-green/10 text-[10px] font-semibold uppercase tracking-wide text-green-deep sm:h-8 sm:w-8 sm:text-[11px] ${className}`}
      aria-hidden
    >
      {letters}
    </span>
  );
}

export function SectionTitle({
  icon,
  children,
  action,
  tone = "soft",
}: {
  icon: LucideIcon;
  children: ReactNode;
  action?: ReactNode;
  tone?: keyof typeof tones;
}) {
  return (
    <div className="mb-1.5 flex items-center justify-between gap-2 sm:mb-2">
      <h2 className="flex min-w-0 items-center gap-1.5 font-serif text-sm tracking-tight sm:gap-2 sm:text-base">
        <IconWell icon={icon} tone={tone} size="sm" />
        <span className="truncate">{children}</span>
      </h2>
      {action}
    </div>
  );
}
