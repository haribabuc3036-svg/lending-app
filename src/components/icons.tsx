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
    size === "sm" ? "h-8 w-8 rounded-lg" : size === "lg" ? "h-11 w-11 rounded-2xl" : "h-9 w-9 rounded-xl";
  const glyph = size === "sm" ? 14 : size === "lg" ? 20 : 16;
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
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green/10 text-xs font-semibold uppercase tracking-wide text-green-deep ${className}`}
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
    <div className="mb-2 flex items-center justify-between gap-3">
      <h2 className="flex min-w-0 items-center gap-2.5 font-serif text-lg tracking-tight">
        <IconWell icon={icon} tone="soft" size="sm" />
        <span className="truncate">{children}</span>
      </h2>
      {action}
    </div>
  );
}
