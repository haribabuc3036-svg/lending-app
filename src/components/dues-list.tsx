"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, ChevronsDownUp, ChevronsUpDown, Clock3 } from "lucide-react";
import { IconWell } from "@/components/icons";
import { formatDate, formatINR } from "@/lib/format";
import type { DueLine } from "@/lib/months";

const STEP = 10;

export function DuesList({
  items,
  startOpen = true,
  title = "Dues",
  showName = true,
  step = STEP,
  compact = false,
}: {
  items: DueLine[];
  startOpen?: boolean;
  title?: string;
  showName?: boolean;
  step?: number;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(startOpen);
  const [count, setCount] = useState(step);
  const shown = items.slice(0, count);
  const hasMore = count < items.length;

  function collapse() {
    setOpen(false);
    setCount(step);
  }

  const rows = (
    <ul className="divide-y divide-line/70">
      {items.length === 0 ? (
        <li className="px-2.5 py-2 text-[11px] text-muted sm:px-4 sm:py-3 sm:text-sm">None</li>
      ) : (
        shown.map((item) => (
          <li key={`${item.href}-${item.dueOn}-${item.amount}-${item.name}`}>
            <Link
              href={item.href}
              className={
                showName
                  ? "grid min-h-8 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-1.5 px-2.5 py-1.5 text-[11px] leading-tight active:bg-paper/70 sm:min-h-11 sm:gap-3 sm:px-4 sm:py-2.5 sm:text-sm"
                  : "flex min-h-8 items-center justify-between gap-1.5 px-2.5 py-1.5 text-[11px] leading-tight active:bg-paper/70 sm:min-h-11 sm:gap-3 sm:px-4 sm:py-2.5 sm:text-sm"
              }
            >
              {showName && (
                <span className="min-w-0 truncate font-medium">{item.name}</span>
              )}
              <span className="font-semibold">{formatINR(item.amount)}</span>
              <span className="shrink-0 text-[10px] text-muted sm:text-sm">
                {formatDate(item.dueOn)}
              </span>
            </Link>
          </li>
        ))
      )}
    </ul>
  );

  const footer = open && items.length > 0 && (
    <div className="grid min-h-8 grid-cols-2 border-t border-line sm:min-h-10">
      {hasMore ? (
        <button
          type="button"
          onClick={() => setCount((value) => value + step)}
          className="inline-flex min-h-8 items-center justify-center gap-1 text-[11px] font-semibold text-green sm:min-h-10 sm:text-sm"
        >
          More
          <ChevronDown size={13} aria-hidden />
        </button>
      ) : (
        <span className="min-h-8 sm:min-h-10" />
      )}
      <button
        type="button"
        onClick={collapse}
        className="inline-flex min-h-8 items-center justify-center gap-1 border-l border-line text-[11px] font-semibold text-green sm:min-h-10 sm:text-sm"
      >
        <ChevronsDownUp size={13} aria-hidden />
        Collapse
      </button>
    </div>
  );

  if (compact) {
    return (
      <div className="mt-1.5">
        {!open ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex min-h-8 items-center gap-1 text-[11px] font-semibold text-green sm:min-h-10 sm:text-sm"
          >
            {title}
            <ChevronsUpDown size={12} aria-hidden />
          </button>
        ) : (
          <>
            <div className="mb-0.5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-green sm:text-sm">{title}</span>
            </div>
            {rows}
            {footer}
          </>
        )}
      </div>
    );
  }

  return (
    <section className="mt-2 overflow-hidden rounded-xl border border-line bg-card shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)] sm:mt-3 sm:rounded-2xl">
      <div className="flex items-center gap-2 border-b border-line px-2.5 py-1.5 sm:px-3 sm:py-2.5">
        <h2 className="flex min-w-0 flex-1 items-center gap-1.5 text-[11px] font-semibold sm:gap-2 sm:text-sm">
          <IconWell icon={Clock3} tone="soft" size="sm" />
          {title}
        </h2>
        {!open && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={false}
            className="inline-flex min-h-8 items-center gap-1 rounded-full px-2 text-[11px] font-semibold text-green hover:bg-green/10 sm:min-h-10 sm:px-3 sm:text-sm"
          >
            <ChevronsUpDown size={14} aria-hidden />
            Expand
          </button>
        )}
      </div>
      {open && (
        <>
          {rows}
          {footer}
        </>
      )}
    </section>
  );
}
