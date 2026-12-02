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
        compact ? "px-3.5 py-3.5" : "px-4 py-4"
      }`}
    >
      <div
        className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/10 blur-2xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-12 left-8 h-28 w-28 rounded-full bg-copper/25 blur-2xl"
        aria-hidden
      />
      <div className="relative">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-sm text-white/70">
              <Sparkles size={14} strokeWidth={2.2} aria-hidden />
              {eyebrow}
            </p>
            <p
              className={`mt-1 font-serif tracking-tight ${
                compact ? "text-2xl" : "text-3xl"
              }`}
            >
              {formatINR(amount)}
            </p>
            {hint && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-white/75">
                <CalendarClock size={13} strokeWidth={2.2} aria-hidden />
                {hint}
              </p>
            )}
            {extras}
          </div>
          {!compact && <IconWell icon={IndianRupee} tone="white" size="lg" />}
        </div>
        {stats.length > 0 && (
          <dl
            className={`mt-4 border-t border-white/15 pt-3 ${
              compact
                ? "space-y-1.5"
                : "grid grid-cols-2 gap-2.5 sm:grid-cols-4"
            }`}
          >
            {stats.map((stat) => (
              <div
                key={stat.label}
                className={
                  compact
                    ? "flex items-baseline justify-between gap-2 text-[11px]"
                    : "rounded-xl bg-white/8 px-2.5 py-2 backdrop-blur-[2px]"
                }
              >
                <dt
                  className={`flex items-center gap-1 text-white/70 ${
                    compact ? "" : "text-[11px]"
                  }`}
                >
                  <stat.icon size={12} strokeWidth={2.2} aria-hidden />
                  {stat.label}
                </dt>
                <dd className={`font-semibold ${compact ? "" : "mt-1 text-sm"}`}>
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
