import type { ReactNode } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  IndianRupee,
  Percent,
  Sparkles,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { IconWell } from "@/components/icons";
import { formatINR } from "@/lib/format";

export function StatCard({
  eyebrow,
  amount,
  hint,
  extras,
  stats,
  compact = false,
}: {
  eyebrow: string;
  amount: number;
  hint?: string;
  extras?: ReactNode;
  stats: { label: string; value: number; icon: LucideIcon }[];
  compact?: boolean;
}) {
  return (
    <section
      className={`relative overflow-hidden rounded-2xl bg-green-deep text-white shadow-[0_12px_28px_-16px_rgba(8,69,54,0.65)] ${
        compact ? "px-2.5 py-2.5 sm:px-3 sm:py-3" : "px-3 py-3 sm:px-3.5 sm:py-3.5"
      }`}
    >
      <div
        className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-white/10 blur-2xl sm:h-32 sm:w-32"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-12 left-8 h-20 w-20 rounded-full bg-copper/25 blur-2xl sm:h-24 sm:w-24"
        aria-hidden
      />
      <div className="relative">
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[11px] text-white/70 sm:text-xs">
              <Sparkles size={12} strokeWidth={2.2} aria-hidden />
              {eyebrow}
            </p>
            <p
              className={`mt-1 font-serif tracking-tight ${
                compact ? "text-xl sm:text-2xl" : "text-xl sm:text-2xl"
              }`}
            >
              {formatINR(amount)}
            </p>
            {hint && (
              <p className="mt-1.5 flex items-start gap-1.5 text-[10px] leading-snug text-white/75 sm:text-[11px]">
                <CalendarClock
                  size={11}
                  strokeWidth={2.2}
                  className="mt-0.5 shrink-0"
                  aria-hidden
                />
                <span>{hint}</span>
              </p>
            )}
            {extras}
          </div>
          {!compact && (
            <span className="hidden sm:inline-flex">
              <IconWell icon={IndianRupee} tone="white" size="lg" />
            </span>
          )}
        </div>
        {stats.length > 0 && (
          <dl
            className={`mt-2.5 border-t border-white/15 pt-2 sm:mt-3 sm:pt-2.5 ${
              compact
                ? "space-y-1"
                : "grid grid-cols-2 gap-1.5 sm:gap-2 sm:grid-cols-4"
            }`}
          >
            {stats.map((stat) => (
              <div
                key={stat.label}
                className={
                  compact
                    ? "flex items-baseline justify-between gap-2 text-[10px] sm:text-[11px]"
                    : "rounded-xl bg-white/8 px-2 py-1.5 backdrop-blur-[2px]"
                }
              >
                <dt
                  className={`flex items-center gap-1 text-white/70 ${
                    compact ? "" : "text-[10px] sm:text-[11px]"
                  }`}
                >
                  <stat.icon size={11} strokeWidth={2.2} aria-hidden />
                  {stat.label}
                </dt>
                <dd
                  className={`font-semibold ${
                    compact ? "" : "mt-0.5 text-[11px] sm:text-xs"
                  }`}
                >
                  {formatINR(stat.value)}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}

export const ledgerStatIcons = {
  taken: ArrowUpRight,
  returned: ArrowDownLeft,
  outstanding: Wallet,
  interest: Percent,
} as const;
