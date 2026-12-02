"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useFormStatus } from "react-dom";
import { Check, RotateCcw } from "lucide-react";
import { markInterestPaid, markInterestUnpaid } from "@/app/actions";
import { Spinner } from "@/components/spinner";
import { formatINR } from "@/lib/format";
import {
  sumMonthCells,
  type InterestClear,
  type InterestMark,
  type MonthCell,
  type MonthColumn,
  type MonthRow,
} from "@/lib/months";

type Filter = "active" | "all";

function matches(row: MonthRow, filter: Filter) {
  if (filter === "all") return true;
  return row.outstanding >= 0.01;
}

function visibleIndexes(count: number) {
  return Array.from({ length: count }, (_, index) => index);
}

export function MonthTable({
  columns,
  rows,
  caption,
  nameLabel = "Person",
  canEdit = false,
  returnTo = "/?notice=payment#months",
  showDetails = true,
  showDueDates = true,
  showFilters = true,
}: {
  columns: MonthColumn[];
  rows: MonthRow[];
  caption?: string;
  nameLabel?: string;
  canEdit?: boolean;
  returnTo?: string;
  showDetails?: boolean;
  showDueDates?: boolean;
  showFilters?: boolean;
}) {
  const [filter, setFilter] = useState<Filter>("active");
  const scroller = useRef<HTMLDivElement>(null);
  const activeFilter = showFilters ? filter : "active";
  const filtered = useMemo(
    () => rows.filter((row) => matches(row, activeFilter)),
    [rows, activeFilter],
  );
  const indexes = useMemo(() => visibleIndexes(columns.length), [columns.length]);
  const viewColumns = indexes.map((index) => columns[index]);
  const viewRows = filtered.map((row) => ({
    ...row,
    cells: indexes.map((index) => row.cells[index]),
  }));
  const indexKey = indexes.join(",");
  const currentKey = columns.find((column) => column.current)?.key ?? "";

  useEffect(() => {
    const node = scroller.current;
    if (!node) return;
    const align = () => {
      const current = node.querySelector<HTMLElement>("[data-current='true']");
      const sticky = node.querySelector("th");
      const stickyWidth = sticky?.getBoundingClientRect().width ?? 0;
      node.scrollLeft = current ? Math.max(0, current.offsetLeft - stickyWidth) : 0;
    };
    align();
    const frame = window.requestAnimationFrame(align);
    return () => window.cancelAnimationFrame(frame);
  }, [activeFilter, indexKey, currentKey]);

  if (rows.length === 0) return null;

  const col =
    "month-col px-1 py-1.5 text-center text-[10px] leading-tight sm:px-1.5 sm:py-2 sm:text-xs sm:leading-snug md:text-sm";

  return (
    <div className="max-w-full overflow-hidden rounded-2xl border border-line bg-white shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)]">
      {showFilters && (
        <div className="flex items-center gap-2 px-3 py-2.5">
          <div
            role="group"
            aria-label="Record filters"
            className="relative grid min-h-11 w-full grid-cols-2 rounded-full border border-line bg-paper p-1"
          >
            <span
              aria-hidden
              className={`pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-green shadow-[0_8px_16px_-12px_rgba(14,107,79,0.9)] transition-transform duration-300 ease-out ${
                filter === "all" ? "translate-x-full" : "translate-x-0"
              }`}
            />
            {(
              [
                ["active", "Active"],
                ["all", "All"],
              ] as const
            ).map(([id, label]) => {
              const selected = filter === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setFilter(id)}
                  className={`relative z-[1] inline-flex min-h-9 touch-manipulation items-center justify-center gap-1.5 rounded-full px-3 text-sm font-semibold transition-colors duration-300 ${
                    selected ? "text-white" : "text-muted"
                  }`}
                >
                  {id === "active" && (
                    <span
                      aria-hidden
                      className={`inline-block h-2 w-2 shrink-0 rounded-full ${
                        selected
                          ? "bg-white filter-active-dot"
                          : "bg-green/55"
                      }`}
                    />
                  )}
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {viewRows.length === 0 ? (
        <p className="px-4 pb-4 text-sm text-muted">No records in this filter.</p>
      ) : viewColumns.length === 0 ? (
        activeFilter === "active" ? (
          <p className="px-4 pb-4 text-sm text-muted">Nothing left to collect in these months.</p>
        ) : (
          <ul className="divide-y divide-line border-t border-line">
            {viewRows.map((row) => (
              <li key={row.key} className="px-4 py-3.5">
                <Link href={row.href} className="block text-sm font-semibold">
                  <NameCell row={row} />
                </Link>
                {showDetails && <RecordDetails loanId={row.loanId} />}
              </li>
            ))}
          </ul>
        )
      ) : (
        <div ref={scroller} className="month-scroller">
          <table
            className="month-table text-left text-xs leading-snug sm:text-sm"
            style={{ "--cols": viewColumns.length + 1 } as CSSProperties}
          >
            <caption className="sr-only">{caption}</caption>
            <thead>
              <tr className="border-b border-line">
                <th className={`${col} sticky left-0 z-[1] bg-white text-left font-medium text-muted`}>
                  {nameLabel}
                </th>
                {viewColumns.map((column) => (
                  <th
                    key={column.key}
                    data-current={column.current ? "true" : undefined}
                    className={`${col} font-medium ${
                      column.current
                        ? "month-current month-current-head"
                        : "text-muted"
                    }`}
                  >
                    <span className="block">{column.month}</span>
                    <span className="block">{column.year}</span>
                    {column.current && (
                      <span className="mt-0.5 inline-flex items-center justify-center rounded-full bg-green px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white sm:text-[11px]">
                        Now
                      </span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {viewRows.map((row) => (
                <tr key={row.key} className="border-b border-line last:border-0">
                  <th className={`${col} sticky left-0 z-[1] bg-white text-left align-top font-semibold`}>
                    <Link href={row.href} className="block rounded-xl py-1.5">
                      <NameCell row={row} />
                    </Link>
                    {showDetails && <RecordDetails loanId={row.loanId} />}
                  </th>
                  {row.cells.map((cell, index) => (
                    <td
                      key={`${row.key}-${viewColumns[index]?.key ?? index}`}
                      className={`${col} align-top ${
                        viewColumns[index]?.current ? "month-current" : ""
                      }`}
                    >
                      <Cell cell={cell} canEdit={canEdit} returnTo={returnTo} showDueDates={showDueDates} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            {viewRows.length > 1 && (
              <tfoot>
                <tr className="border-t border-line bg-paper">
                  <th className={`${col} sticky left-0 z-[1] bg-paper text-left font-semibold`}>All</th>
                  {sumMonthCells(viewRows).map((cell, index) => (
                    <td
                      key={`total-${viewColumns[index]?.key ?? index}`}
                      className={`${col} align-top ${
                        viewColumns[index]?.current ? "month-current" : ""
                      }`}
                    >
                      <Cell cell={cell} canEdit={false} returnTo={returnTo} showDueDates={showDueDates} />
                    </td>
                  ))}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
    </div>
  );
}

function RecordDetails({ loanId }: { loanId: string | null }) {
  if (!loanId) return null;
  return (
    <Link
      href={`/records/${loanId}`}
      className="mt-1 inline-flex min-h-8 items-center text-xs font-semibold text-green"
    >
      View details
    </Link>
  );
}

function NameCell({ row }: { row: MonthRow }) {
  const settled = row.outstanding < 0.01;
  const partial = !settled && row.principalPaid >= 0.01;
  if (partial || settled) {
    return (
      <>
        <span className="block truncate">{row.title}</span>
        <span className="mt-0.5 block font-normal text-muted line-through decoration-2">
          {formatINR(row.principal)}
        </span>
        <span className="block font-semibold text-ink">
          {partial ? `${formatINR(row.outstanding)} left` : "Overall paid"}
        </span>
        {row.rateText && (
          <span className="block font-normal text-muted">{row.rateText}</span>
        )}
      </>
    );
  }
  return (
    <>
      <span className="block truncate">{row.title}</span>
      <span className="mt-0.5 block truncate font-normal text-muted">{row.detail}</span>
    </>
  );
}

function Cell({
  cell,
  canEdit,
  returnTo,
  showDueDates,
}: {
  cell: MonthCell;
  canEdit: boolean;
  returnTo: string;
  showDueDates: boolean;
}) {
  const content = <CellText cell={cell} showDueDates={showDueDates} />;
  return (
    <div className="flex flex-col items-center">
      {cell.href ? (
        <Link
          href={cell.href}
          className="flex w-full flex-col items-center justify-center rounded-md px-0.5 py-1"
        >
          {content}
        </Link>
      ) : (
        <div className="flex w-full flex-col items-center justify-center px-0.5 py-1">
          {content}
        </div>
      )}
      {canEdit && cell.marks.length > 0 && (
        <MarkInterestButton marks={cell.marks} returnTo={returnTo} />
      )}
      {canEdit && cell.status === "paid" && cell.clears.some((clear) => clear.paymentIds.length > 0) && (
        <MarkInterestUnpaidButton clears={cell.clears} returnTo={returnTo} />
      )}
    </div>
  );
}

function CellText({ cell, showDueDates }: { cell: MonthCell; showDueDates: boolean }) {
  if (cell.status === "none") return <span className="text-muted">—</span>;
  if (cell.status === "paid") {
    return (
      <>
        <span className="text-[11px] font-semibold text-muted line-through decoration-2 sm:text-sm">
          {formatINR(cell.due)}
        </span>
        <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wide text-green sm:text-xs">
          Paid
        </span>
      </>
    );
  }
  if (cell.status === "partial") {
    return (
      <>
        <span className="text-[11px] font-semibold sm:text-sm">{formatINR(cell.due)}</span>
        <span className="mt-0.5 text-[9px] text-muted sm:text-xs">
          {formatINR(cell.paid)} entered
          {showDueDates && cell.dueText ? ` · Due ${cell.dueText}` : ""}
        </span>
      </>
    );
  }
  return (
    <>
      <span className="text-[11px] font-semibold sm:text-sm">{formatINR(cell.due)}</span>
      {showDueDates && (
        <span className="mt-0.5 text-[9px] text-muted sm:text-xs">
          {cell.dueText ? `Due ${cell.dueText}` : "Due"}
        </span>
      )}
    </>
  );
}

function MarkInterestButton({ marks, returnTo }: { marks: InterestMark[]; returnTo: string }) {
  return (
    <form action={markInterestPaid} className="w-full px-1 pb-1">
      <input type="hidden" name="marks" value={JSON.stringify(marks)} />
      <input type="hidden" name="returnTo" value={returnTo} />
      <MarkSubmit />
    </form>
  );
}

function MarkSubmit() {
  const pending = useFormStatus().pending;
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      aria-label="Mark interest paid"
      className="inline-flex min-h-9 w-full touch-manipulation items-center justify-center gap-0.5 rounded-full bg-green px-1 text-[10px] font-semibold leading-tight text-white disabled:opacity-60 sm:min-h-10 sm:gap-1 sm:px-2 sm:text-xs"
    >
      {pending ? (
        <Spinner size={12} />
      ) : (
        <Check size={12} strokeWidth={2.4} aria-hidden />
      )}
      {pending ? (
        "…"
      ) : (
        <>
          Mark
          <span className="hidden sm:inline"> paid</span>
        </>
      )}
    </button>
  );
}

function MarkInterestUnpaidButton({
  clears,
  returnTo,
}: {
  clears: InterestClear[];
  returnTo: string;
}) {
  return (
    <form action={markInterestUnpaid} className="w-full px-1 pb-1">
      <input type="hidden" name="clears" value={JSON.stringify(clears)} />
      <input type="hidden" name="returnTo" value={returnTo} />
      <UnpaidSubmit />
    </form>
  );
}

function UnpaidSubmit() {
  const pending = useFormStatus().pending;
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      aria-label="Mark interest unpaid"
      className="inline-flex min-h-9 w-full touch-manipulation items-center justify-center gap-0.5 rounded-full border border-line bg-white px-1 text-[10px] font-semibold leading-tight text-ink disabled:opacity-60 sm:min-h-10 sm:gap-1 sm:px-2 sm:text-xs"
    >
      {pending ? (
        <Spinner size={12} />
      ) : (
        <RotateCcw size={12} strokeWidth={2.4} aria-hidden />
      )}
      {pending ? (
        "…"
      ) : (
        <>
          Unpaid
        </>
      )}
    </button>
  );
}
