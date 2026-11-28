"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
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
  const shown: number[] = [];
  for (let index = 0; index < count; index += 1) {
    const cells = rows.map((row) => row.cells[index]).filter((cell) => cell);
    if (cells.some((cell) => cell.status !== "none")) shown.push(index);
  }
  if (shown.length === 0 || shown.length >= 3 || count <= shown.length) return shown;
  const keep = new Set(shown);
  let left = shown[0];
  let right = shown[shown.length - 1];
  while (keep.size < 3 && (left > 0 || right < count - 1)) {
    if (right < count - 1) keep.add(++right);
    if (keep.size >= 3) break;
    if (left > 0) keep.add(--left);
  }
  return [...keep].sort((a, b) => a - b);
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
  interestHref = "/interest",
}: {
  columns: MonthColumn[];
  rows: MonthRow[];
  caption?: string;
  nameLabel?: string;
  canEdit?: boolean;
  returnTo?: string;
  showDetails?: boolean;
  showDueDates?: boolean;
  interestHref?: string;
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
    if (!node || window.innerWidth < 640) return;
    const current = node.querySelector<HTMLElement>("[data-current='true']");
    const sticky = node.querySelector("th");
    const stickyWidth = sticky?.getBoundingClientRect().width ?? 0;
    node.scrollLeft = current ? Math.max(0, current.offsetLeft - stickyWidth) : 0;
  }, [filter, indexKey]);

  if (rows.length === 0) return null;

  const col = "month-col px-0.5 py-1 text-center text-[10px] leading-tight";

  return (
    <div className="max-w-full rounded-2xl border border-line bg-white">
      <div className="flex items-center gap-2 px-2 py-2">
        <select
          aria-label="Record filters"
          value={filter}
          onChange={(event) => setFilter(event.target.value as Filter)}
          className="min-h-8 min-w-0 flex-1 rounded-lg border border-line bg-white px-2 text-xs text-ink"
        >
          {filters.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
        <Link
          href={interestHref}
          className="inline-flex min-h-8 shrink-0 items-center rounded-full bg-green px-3 text-xs font-semibold text-white"
        >
          Interest
        </Link>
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
        <div ref={scroller} className="month-scroller">
          <table
            className="month-table text-left text-[10px] leading-tight"
            style={{ "--cols": viewColumns.length + 1 } as CSSProperties}
          >
            <caption className="sr-only">{caption}</caption>
            <thead>
              <tr className="border-b border-line">
                <th className={`${col} sticky left-0 z-10 bg-white text-left font-medium text-muted`}>
                  {nameLabel}
                </th>
                {viewColumns.map((column) => (
                  <th
                    key={column.key}
                    data-current={column.current ? "true" : undefined}
                    className={`${col} font-medium ${
                      column.current ? "bg-green-soft text-ink" : "text-muted"
                    }`}
                  >
                    <span className="block">{column.month}</span>
                    <span className="block">{column.year}</span>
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
                  <th className={`${col} sticky left-0 z-10 bg-white text-left align-top font-semibold`}>
                    <Link href={row.href} className="block rounded-xl py-1">
                      <NameCell row={row} />
                    </Link>
                    {showDetails && <RecordDetails loanId={row.loanId} />}
                  </th>
                  {row.cells.map((cell, index) => (
                    <td
                      key={`${row.key}-${viewColumns[index]?.key ?? index}`}
                      className={`${col} align-top ${
                        viewColumns[index]?.current ? "bg-green-soft" : ""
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
                  <th className={`${col} sticky left-0 z-10 bg-paper text-left font-semibold`}>All</th>
                  {sumMonthCells(viewRows).map((cell, index) => (
                    <td
                      key={`total-${viewColumns[index]?.key ?? index}`}
                      className={`${col} align-top ${
                        viewColumns[index]?.current ? "bg-green-soft" : ""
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
      className="mt-0.5 inline-flex items-center text-[10px] font-semibold text-green sm:text-xs"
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
        <span className="mt-0.5 block font-normal text-muted line-through decoration-2">
          {formatINR(row.principal)}
        </span>
        <span className="block font-semibold text-ink">
          {kind === "partial" ? `${formatINR(row.outstanding)} left` : "Overall paid"}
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
          className="flex w-full flex-col items-center justify-center rounded-md px-0.5 py-0.5"
        >
          {content}
        </Link>
      ) : (
        <div className="flex w-full flex-col items-center justify-center px-0.5 py-0.5">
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
          {showDueDates && cell.dueText ? ` · Due ${cell.dueText}` : ""}
        </span>
      </>
    );
  }
  return (
    <>
      <span className="font-semibold">{formatINR(cell.due)}</span>
      {showDueDates && (
        <span className="mt-0.5 text-[11px] text-muted">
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
      aria-label="Mark interest paid"
      className="inline-flex min-h-7 w-full touch-manipulation items-center justify-center rounded-full bg-green px-0.5 text-[10px] font-semibold leading-tight text-white disabled:opacity-60"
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
      className="inline-flex min-h-7 w-full touch-manipulation items-center justify-center rounded-full border border-line bg-white px-0.5 text-[10px] font-semibold leading-tight text-ink disabled:opacity-60"
    >
      {pending ? "Saving…" : "Mark unpaid"}
    </button>
  );
}
