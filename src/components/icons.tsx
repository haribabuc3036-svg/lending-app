import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

const tones = {
  green: "bg-green/10 text-green",
  copper: "bg-copper-soft text-copper",
  paper: "bg-paper text-muted",
  white: "bg-white/15 text-white",
  soft: "bg-[#e8f4ef] text-green-deep",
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
      ? "h-7 w-7 rounded-md sm:h-8 sm:w-8 sm:rounded-lg"
      : size === "lg"
        ? "h-9 w-9 rounded-xl sm:h-11 sm:w-11 sm:rounded-2xl"
        : "h-8 w-8 rounded-lg sm:h-9 sm:w-9 sm:rounded-xl";
  const glyph = size === "sm" ? 13 : size === "lg" ? 18 : 15;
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
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green/10 text-[10px] font-semibold uppercase tracking-wide text-green-deep sm:h-9 sm:w-9 sm:text-xs ${className}`}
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
}: {
  icon: LucideIcon;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-1.5 flex items-center justify-between gap-2 sm:mb-2 sm:gap-3">
      <h2 className="flex min-w-0 items-center gap-2 font-serif text-base tracking-tight sm:gap-2.5 sm:text-lg">
        <IconWell icon={icon} tone="soft" size="sm" />
        <span className="truncate">{children}</span>
      </h2>
      {action}
    </div>
  );
}
