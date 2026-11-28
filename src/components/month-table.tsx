"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { markInterestPaid, markInterestUnpaid } from "@/app/actions";
import { formatINR } from "@/lib/format";
import {
  sumMonthCells,
  type InterestClear,
  type InterestMark,
  type MonthCell,
  type MonthColumn,
  type MonthRow,
} from "@/lib/months";

type Filter = "active" | "partial" | "settled" | "all";

const filters: { id: Filter; label: string }[] = [
  { id: "active", label: "Active" },
  { id: "partial", label: "Partially paid" },
  { id: "settled", label: "Overall paid" },
  { id: "all", label: "All" },
];

function rowKind(row: MonthRow): Exclude<Filter, "all"> {
  if (row.outstanding < 0.01) return "settled";
  if (row.principalPaid >= 0.01) return "partial";
  return "active";
}

function matches(row: MonthRow, filter: Filter) {
  const kind = rowKind(row);
  if (filter === "all") return true;
  if (filter === "active") return kind !== "settled";
  return kind === filter;
}

function visibleIndexes(rows: MonthRow[], count: number) {
  const indexes: number[] = [];
  for (let index = 0; index < count; index += 1) {
    const cells = rows.map((row) => row.cells[index]).filter((cell) => cell);
    if (cells.length === 0) continue;
    const anyShown = cells.some((cell) => cell.status !== "none");
    if (anyShown) indexes.push(index);
  }
  return indexes;
}

export function MonthTable({
  columns,
  rows,
  caption,
  nameLabel = "Person",
  canEdit = false,
  returnTo = "/?notice=payment#months",
  showDetails = true,
}: {
  columns: MonthColumn[];
  rows: MonthRow[];
  caption: string;
  nameLabel?: string;
  canEdit?: boolean;
  returnTo?: string;
  showDetails?: boolean;
}) {
  const [filter, setFilter] = useState<Filter>("active");
  const scroller = useRef<HTMLDivElement>(null);
  const filtered = useMemo(() => rows.filter((row) => matches(row, filter)), [rows, filter]);
  const indexes = useMemo(
    () => visibleIndexes(filtered, columns.length),
    [filtered, columns.length],
  );
  const viewColumns = indexes.map((index) => columns[index]);
  const viewRows = filtered.map((row) => ({
    ...row,
    cells: indexes.map((index) => row.cells[index]),
  }));
  const indexKey = indexes.join(",");

  useEffect(() => {
    const node = scroller.current;
    if (!node) return;
    const current = node.querySelector<HTMLElement>("[data-current='true']");
    const sticky = node.querySelector("th");
    const stickyWidth = sticky?.getBoundingClientRect().width ?? 0;
    node.scrollLeft = current ? Math.max(0, current.offsetLeft - stickyWidth) : 0;
  }, [filter, indexKey]);

  if (rows.length === 0) return null;

  return (
    <div className="max-w-full rounded-3xl border border-line bg-white">
      <p className="border-b border-line px-4 py-3 text-sm leading-6 text-muted">{caption}</p>
      <div className="flex flex-wrap gap-2 px-3 py-3" role="tablist" aria-label="Record filters">
        {filters.map((item) => {
          const selected = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setFilter(item.id)}
              className={`inline-flex min-h-11 touch-manipulation items-center rounded-full px-3 text-sm font-semibold ${
                selected ? "bg-green text-white" : "border border-line bg-white text-ink"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {viewRows.length === 0 ? (
        <p className="px-4 pb-4 text-sm text-muted">No records in this filter.</p>
      ) : viewColumns.length === 0 ? (
        filter === "active" ? (
          <p className="px-4 pb-4 text-sm text-muted">Nothing left to collect in these months.</p>
        ) : (
          <ul className="divide-y divide-line border-t border-line">
            {viewRows.map((row) => (
              <li key={row.key} className="px-4 py-3">
                <Link href={row.href} className="block font-semibold">
                  <NameCell row={row} />
                </Link>
                {showDetails && <RecordDetails loanId={row.loanId} />}
              </li>
            ))}
          </ul>
        )
      ) : (
        <div ref={scroller} className="overflow-x-auto overscroll-x-contain">
          <table className="w-max min-w-full border-collapse text-left text-sm">
            <caption className="sr-only">{caption}</caption>
            <thead>
              <tr className="border-b border-line">
                <th className="sticky left-0 z-10 min-w-36 bg-white px-4 py-3 font-medium text-muted">
                  {nameLabel}
                </th>
                {viewColumns.map((column) => (
                  <th
                    key={column.key}
                    data-current={column.current ? "true" : undefined}
                    className={`min-w-28 px-3 py-3 text-center font-medium ${
                      column.current ? "bg-green-soft text-ink" : "text-muted"
                    }`}
                  >
                    <span className="block">{column.month}</span>
                    <span className="block text-xs">{column.year}</span>
                    {column.current && (
                      <span className="mt-0.5 block text-[11px] font-semibold uppercase tracking-wide text-green">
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
                  <th className="sticky left-0 z-10 max-w-44 bg-white px-4 py-3 align-top font-semibold">
                    <Link href={row.href} className="block rounded-xl py-1">
                      <NameCell row={row} />
                    </Link>
                    {showDetails && <RecordDetails loanId={row.loanId} />}
                  </th>
                  {row.cells.map((cell, index) => (
                    <td
                      key={`${row.key}-${viewColumns[index]?.key ?? index}`}
                      className={`px-1 py-2 text-center align-top ${
                        viewColumns[index]?.current ? "bg-green-soft" : ""
                      }`}
                    >
                      <Cell cell={cell} canEdit={canEdit} returnTo={returnTo} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            {viewRows.length > 1 && (
              <tfoot>
                <tr className="border-t border-line bg-paper">
                  <th className="sticky left-0 z-10 bg-paper px-4 py-3 font-semibold">All</th>
                  {sumMonthCells(viewRows).map((cell, index) => (
                    <td
                      key={`total-${viewColumns[index]?.key ?? index}`}
                      className={`px-1 py-2 text-center align-top ${
                        viewColumns[index]?.current ? "bg-green-soft" : ""
                      }`}
                    >
                      <Cell cell={cell} canEdit={false} returnTo={returnTo} />
                    </td>
                  ))}
                </tr>
              </tfoot>
            )}
          </table>
          {viewColumns.length > 2 && (
            <p className="px-4 py-2 text-xs text-muted sm:hidden">Swipe sideways for more months.</p>
          )}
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
      className="mt-1 inline-flex min-h-11 items-center text-xs font-semibold text-green"
    >
      View details
    </Link>
  );
}

function NameCell({ row }: { row: MonthRow }) {
  const kind = rowKind(row);
  if (kind === "partial" || kind === "settled") {
    return (
      <>
        <span className="block truncate">{row.title}</span>
        <span className="mt-0.5 block text-xs font-normal text-muted line-through decoration-2">
          {formatINR(row.principal)}
        </span>
        <span className="block text-xs font-semibold text-ink">
          {kind === "partial" ? `${formatINR(row.outstanding)} left` : "Overall paid"}
        </span>
        {row.rateText && (
          <span className="block text-xs font-normal text-muted">{row.rateText}</span>
        )}
      </>
    );
  }
  return (
    <>
      <span className="block truncate">{row.title}</span>
      <span className="mt-0.5 block truncate text-xs font-normal text-muted">{row.detail}</span>
    </>
  );
}

function Cell({
  cell,
  canEdit,
  returnTo,
}: {
  cell: MonthCell;
  canEdit: boolean;
  returnTo: string;
}) {
  const content = <CellText cell={cell} />;
  return (
    <div className="flex min-w-28 flex-col items-center">
      {cell.href ? (
        <Link
          href={cell.href}
          className="flex min-h-14 w-full flex-col items-center justify-center rounded-xl px-2 py-2"
        >
          {content}
        </Link>
      ) : (
        <div className="flex min-h-14 w-full flex-col items-center justify-center px-2 py-2">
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

function CellText({ cell }: { cell: MonthCell }) {
  if (cell.status === "none") return <span className="text-muted">—</span>;
  if (cell.status === "paid") {
    return (
      <>
        <span className="font-semibold text-muted line-through decoration-2">{formatINR(cell.due)}</span>
        <span className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-green">Paid</span>
      </>
    );
  }
  if (cell.status === "partial") {
    return (
      <>
        <span className="font-semibold">{formatINR(cell.due)}</span>
        <span className="mt-0.5 text-[11px] text-muted">
          {formatINR(cell.paid)} entered
          {cell.dueText ? ` · Due ${cell.dueText}` : ""}
        </span>
      </>
    );
  }
  return (
    <>
      <span className="font-semibold">{formatINR(cell.due)}</span>
      <span className="mt-0.5 text-[11px] text-muted">
        {cell.dueText ? `Due ${cell.dueText}` : "Due"}
      </span>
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
      aria-label="Mark interest paid"
      className="inline-flex min-h-11 w-full touch-manipulation items-center justify-center rounded-full bg-green px-2 text-xs font-semibold text-white disabled:opacity-60"
    >
      {pending ? "Saving…" : "Mark paid"}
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
      aria-label="Mark interest unpaid"
      className="inline-flex min-h-11 w-full touch-manipulation items-center justify-center rounded-full border border-line bg-white px-2 text-xs font-semibold text-ink disabled:opacity-60"
    >
      {pending ? "Saving…" : "Mark unpaid"}
    </button>
  );
}
