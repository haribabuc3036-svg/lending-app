"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { Check, RotateCcw } from "lucide-react";
import { markInterestPaid, markInterestUnpaid } from "@/app/actions";
import { useBackgroundSave } from "@/components/background-save";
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
  showDueDates = true,
  showFilters = true,
  showDetailsLink = true,
}: {
  columns: MonthColumn[];
  rows: MonthRow[];
  caption?: string;
  nameLabel?: string;
  canEdit?: boolean;
  returnTo?: string;
  showDueDates?: boolean;
  showFilters?: boolean;
  showDetailsLink?: boolean;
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
    "month-col px-0.5 py-1.5 text-center text-[11px] leading-snug sm:px-1 sm:py-1.5 sm:text-xs";
  const nameCol = `${col} sticky left-0 z-[1] pl-2 text-left sm:pl-2.5`;

  return (
    <div className="max-w-full overflow-hidden rounded-2xl border border-line bg-white shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)]">
      {showFilters && (
        <div className="flex items-center gap-2 px-3 py-2.5">
          <div
            role="group"
            aria-label="Record filters"
            className="relative grid min-h-8 w-full grid-cols-2 rounded-full border border-line bg-paper p-0.5 sm:min-h-9"
          >
            <span
              aria-hidden
              className={`pointer-events-none absolute inset-y-0.5 left-0.5 w-[calc(50%-0.25rem)] rounded-full bg-green shadow-[0_8px_16px_-12px_rgba(14,107,79,0.9)] transition-transform duration-300 ease-out ${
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
                  className={`relative z-[1] inline-flex min-h-7 touch-manipulation items-center justify-center gap-1 rounded-full px-2 text-[10px] font-semibold transition-colors duration-300 sm:min-h-8 sm:text-[11px] ${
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
        <p className="px-3 pb-3 text-[11px] text-muted sm:text-xs">No records in this filter.</p>
      ) : viewColumns.length === 0 ? (
        activeFilter === "active" ? (
          <p className="px-3 pb-3 text-[11px] text-muted sm:text-xs">Nothing left to collect in these months.</p>
        ) : (
          <ul className="divide-y divide-line border-t border-line">
            {viewRows.map((row) => (
              <li key={row.key} className="px-3 py-2.5">
                <Link href={row.href} className="block text-[11px] font-semibold sm:text-xs">
                  <NameCell row={row} />
                </Link>
              </li>
            ))}
          </ul>
        )
      ) : (
        <div ref={scroller} className="month-scroller">
          <table
            className="month-table text-left text-[11px] leading-snug sm:text-xs"
            style={{ "--cols": viewColumns.length + 1 } as CSSProperties}
          >
            <caption className="sr-only">{caption}</caption>
            <thead>
              <tr className="border-b border-line">
                <th className={`${nameCol} bg-white font-medium text-muted`}>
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
                      <span className="mt-0.5 inline-flex items-center justify-center rounded-full bg-green px-1 py-px text-[9px] font-semibold uppercase tracking-wide text-white">
                        Now
                      </span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {viewRows.map((row) => (
                <tr key={row.key} className="border-b border-line/70 last:border-0">
                  <th className={`${nameCol} bg-white align-top font-semibold`}>
                    <div className="py-0.5 pr-1">
                      <NameCell row={row} />
                      {showDetailsLink && (
                        <Link
                          href={row.href}
                          className="mt-0.5 inline-flex min-h-6 items-center text-[11px] font-semibold text-green sm:text-xs"
                        >
                          View details
                        </Link>
                      )}
                    </div>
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
                  <th className={`${nameCol} bg-paper font-semibold`}>All</th>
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
  const [preview, setPreview] = useState<"paid" | "due" | null>(null);
  const view =
    preview === "paid"
      ? { ...cell, status: "paid" as const, marks: [] }
      : preview === "due"
        ? { ...cell, status: "due" as const, clears: [] }
        : cell;
  const content = <CellText cell={view} showDueDates={showDueDates} />;
  return (
    <div className="flex flex-col items-center gap-0.5">
      {view.href ? (
        <Link
          href={view.href}
          className="flex w-full flex-col items-center justify-center rounded-md px-0.5 py-0.5"
        >
          {content}
        </Link>
      ) : (
        <div className="flex w-full flex-col items-center justify-center px-0.5 py-0.5">
          {content}
        </div>
      )}
      {canEdit && view.marks.length > 0 && (
        <MarkInterestButton
          marks={view.marks}
          returnTo={returnTo}
          onConfirm={() => setPreview("paid")}
          onRevert={() => setPreview(null)}
        />
      )}
      {canEdit && view.status === "paid" && view.clears.some((clear) => clear.paymentIds.length > 0) && (
        <MarkInterestUnpaidButton
          clears={view.clears}
          returnTo={returnTo}
          onConfirm={() => setPreview("due")}
          onRevert={() => setPreview(null)}
        />
      )}
    </div>
  );
}

function CellText({ cell, showDueDates }: { cell: MonthCell; showDueDates: boolean }) {
  if (cell.status === "none") return <span className="text-muted">—</span>;
  if (cell.status === "paid") {
    return (
      <>
        <span className="text-[11px] font-semibold leading-tight text-muted line-through decoration-2 sm:text-xs">
          {formatINR(cell.due)}
        </span>
        <span className="text-[9px] font-semibold uppercase leading-tight tracking-wide text-green sm:text-[10px]">
          Paid
        </span>
      </>
    );
  }
  if (cell.status === "partial") {
    return (
      <>
        <span className="text-[11px] font-semibold leading-tight sm:text-xs">
          {formatINR(cell.due)}
        </span>
        <span className="text-[10px] leading-tight text-muted sm:text-[11px]">
          {formatINR(cell.paid)} entered
          {showDueDates && cell.dueText ? ` · ${cell.dueText}` : ""}
        </span>
      </>
    );
  }
  return (
    <>
      <span className="text-[11px] font-semibold leading-tight sm:text-xs">
        {formatINR(cell.due)}
      </span>
      {showDueDates && cell.dueText && (
        <span className="text-[10px] font-medium leading-tight text-muted sm:text-[11px]">
          {cell.dueText}
        </span>
      )}
    </>
  );
}

function MarkInterestButton({
  marks,
  returnTo,
  onConfirm,
  onRevert,
}: {
  marks: InterestMark[];
  returnTo: string;
  onConfirm: () => void;
  onRevert: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { error, run } = useBackgroundSave();

  async function confirm() {
    onConfirm();
    dialogRef.current?.close();
    const data = new FormData();
    data.set("marks", JSON.stringify(marks));
    data.set("returnTo", returnTo);
    const ok = await run(() => markInterestPaid(data));
    if (!ok) onRevert();
  }

  return (
    <div className="w-full px-0.5 pb-0.5">
      <button
        type="button"
        aria-label="Mark interest paid"
        onClick={() => dialogRef.current?.showModal()}
        className="inline-flex min-h-6 w-full touch-manipulation items-center justify-center gap-0.5 rounded-full bg-green px-1 text-[9px] font-semibold leading-none text-white sm:min-h-7 sm:text-[10px]"
      >
        <Check size={9} strokeWidth={2.5} aria-hidden />
        Mark
        <span className="hidden sm:inline"> paid</span>
      </button>
      {error && <p className="mt-0.5 text-center text-[8px] text-danger">{error}</p>}
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        className="w-[min(20rem,calc(100vw-2rem))] rounded-3xl border border-line bg-card p-5 text-ink shadow-xl"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <h2 id={titleId} className="font-serif text-lg tracking-tight sm:text-xl">
          Mark paid
        </h2>
        <p className="mt-2 text-[11px] leading-5 text-muted sm:text-xs">
          Mark this interest as paid?
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            className="inline-flex min-h-10 w-full touch-manipulation items-center justify-center rounded-full border border-line bg-white px-3 text-[11px] font-semibold text-ink sm:text-xs"
            onClick={() => dialogRef.current?.close()}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirm}
            className="inline-flex min-h-10 w-full touch-manipulation items-center justify-center rounded-full bg-green px-3 text-[11px] font-semibold text-white sm:text-xs"
          >
            Confirm
          </button>
        </div>
      </dialog>
    </div>
  );
}

function MarkInterestUnpaidButton({
  clears,
  returnTo,
  onConfirm,
  onRevert,
}: {
  clears: InterestClear[];
  returnTo: string;
  onConfirm: () => void;
  onRevert: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { error, run } = useBackgroundSave();

  async function confirm() {
    onConfirm();
    dialogRef.current?.close();
    const data = new FormData();
    data.set("clears", JSON.stringify(clears));
    data.set("returnTo", returnTo);
    const ok = await run(() => markInterestUnpaid(data));
    if (!ok) onRevert();
  }

  return (
    <div className="w-full px-0.5 pb-px">
      <button
        type="button"
        aria-label="Mark interest unpaid"
        onClick={() => dialogRef.current?.showModal()}
        className="inline-flex min-h-6 w-full touch-manipulation items-center justify-center gap-0.5 rounded-full border border-line bg-white px-1 text-[9px] font-semibold leading-none text-ink sm:min-h-7 sm:text-[10px]"
      >
        <RotateCcw size={9} strokeWidth={2.5} aria-hidden />
        Unpaid
      </button>
      {error && <p className="mt-0.5 text-center text-[8px] text-danger">{error}</p>}
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        className="w-[min(20rem,calc(100vw-2rem))] rounded-3xl border border-line bg-card p-5 text-ink shadow-xl"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <h2 id={titleId} className="font-serif text-lg tracking-tight sm:text-xl">
          Mark unpaid
        </h2>
        <p className="mt-2 text-[11px] leading-5 text-muted sm:text-xs">
          Mark this interest as unpaid?
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            className="inline-flex min-h-10 w-full touch-manipulation items-center justify-center rounded-full border border-line bg-white px-3 text-[11px] font-semibold text-ink sm:text-xs"
            onClick={() => dialogRef.current?.close()}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirm}
            className="inline-flex min-h-10 w-full touch-manipulation items-center justify-center rounded-full bg-green px-3 text-[11px] font-semibold text-white sm:text-xs"
          >
            Confirm
          </button>
        </div>
      </dialog>
    </div>
  );
}
