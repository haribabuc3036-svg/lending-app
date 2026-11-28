"use client";

import Link from "next/link";
import { useState } from "react";
import { formatDate, formatINR } from "@/lib/format";
import type { DueLine } from "@/lib/months";

const STEP = 10;

export function DuesList({
  items,
  startOpen = false,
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
  const [count, setCount] = useState(step);
  const shown = items.slice(0, count);
  const hasMore = count < items.length;
  const pad = compact ? "px-0" : "px-3";

  const list = (
    <>
      <ul className={`divide-y divide-line ${pad}`}>
        {items.length === 0 ? (
          <li className="py-1.5 text-xs text-muted">None</li>
        ) : (
          shown.map((item) => (
            <li key={`${item.href}-${item.dueOn}-${item.amount}`}>
              <Link
                href={item.href}
                className={
                  showName
                    ? "grid grid-cols-[minmax(0,1fr)_auto_auto] items-baseline gap-2 py-1 text-xs"
                    : "flex items-baseline justify-between gap-2 py-1 text-xs"
                }
              >
                {showName && <span className="truncate font-medium">{item.name}</span>}
                <span>{formatINR(item.amount)}</span>
                <span className="text-muted">{formatDate(item.dueOn)}</span>
              </Link>
            </li>
          ))
        )}
      </ul>
      {hasMore && (
        <button
          type="button"
          onClick={() => setCount((value) => value + step)}
          className={`w-full py-1 text-xs font-semibold text-green ${compact ? "" : "border-t border-line px-3"}`}
        >
          More
        </button>
      )}
    </>
  );

  if (startOpen) {
    return (
      <section className={compact ? "mt-1" : "mt-2 rounded-xl border border-line bg-card"}>
        {!compact && <h2 className="px-3 py-2 text-xs font-semibold">{title}</h2>}
        {list}
      </section>
    );
  }

  return (
    <details className={compact ? "mt-1" : "mt-2 rounded-xl border border-line bg-card"}>
      <summary
        className={
          compact
            ? "!min-h-7 cursor-pointer text-[11px] font-semibold text-green"
            : "!min-h-8 cursor-pointer px-3 text-xs font-semibold"
        }
      >
        {title}
      </summary>
      <div className={compact ? "" : "border-t border-line"}>{list}</div>
    </details>
  );
}
