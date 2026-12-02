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
      className={`relative overflow-hidden rounded-xl bg-green-deep text-white shadow-[0_10px_22px_-16px_rgba(8,69,54,0.65)] sm:rounded-2xl ${
        compact ? "px-2.5 py-2 sm:px-3.5 sm:py-3.5" : "px-2.5 py-2.5 sm:px-4 sm:py-4"
      }`}
    >
      <div
        className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full bg-white/10 blur-2xl sm:h-36 sm:w-36"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-12 left-8 h-20 w-20 rounded-full bg-copper/25 blur-2xl sm:h-28 sm:w-28"
        aria-hidden
      />
      <div className="relative">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="flex items-center gap-1 text-[10px] leading-none text-white/70 sm:gap-1.5 sm:text-sm">
              <Sparkles size={11} strokeWidth={2.2} aria-hidden />
              {eyebrow}
            </p>
            <p
              className={`mt-1 font-serif leading-none tracking-tight sm:mt-1.5 ${
                compact ? "text-lg sm:text-2xl" : "text-xl sm:text-3xl"
              }`}
            >
              {formatINR(amount)}
            </p>
            {hint && (
              <p className="mt-1 flex items-start gap-1 text-[9px] leading-snug text-white/75 sm:mt-1.5 sm:gap-1.5 sm:text-xs">
                <CalendarClock
                  size={11}
                  strokeWidth={2.2}
                  className="mt-px shrink-0"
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
            className={`mt-2 border-t border-white/15 pt-1.5 sm:mt-4 sm:pt-3 ${
              compact
                ? "space-y-0.5 sm:space-y-1.5"
                : "grid grid-cols-2 gap-1 sm:gap-2.5 sm:grid-cols-4"
            }`}
          >
            {stats.map((stat) => (
              <div
                key={stat.label}
                className={
                  compact
                    ? "flex items-baseline justify-between gap-2 text-[9px] sm:text-[11px]"
                    : "rounded-md bg-white/8 px-1.5 py-1 backdrop-blur-[2px] sm:rounded-xl sm:px-2.5 sm:py-2"
                }
              >
                <dt
                  className={`flex items-center gap-0.5 text-white/70 sm:gap-1 ${
                    compact ? "" : "text-[9px] sm:text-[11px]"
                  }`}
                >
                  <stat.icon size={10} strokeWidth={2.2} aria-hidden />
                  {stat.label}
                </dt>
                <dd
                  className={`font-semibold leading-none ${
                    compact ? "" : "mt-0.5 text-[10px] sm:mt-1 sm:text-sm"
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
