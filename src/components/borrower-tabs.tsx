"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowDownLeft,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  CircleDollarSign,
  Clock3,
  Percent,
  Wallet,
} from "lucide-react";
import { IconWell } from "@/components/icons";
import { formatDate, formatINR, paymentLabel } from "@/lib/format";
import type { DueLine } from "@/lib/months";

type PaymentItem = {
  id: string;
  loanId: string;
  kind: "interest" | "principal" | "partial";
  amount: number;
  paidOn: string;
};

const STEP = 10;

function paymentIcon(kind: PaymentItem["kind"]) {
  if (kind === "interest") return Percent;
  if (kind === "partial") return ArrowDownLeft;
  return Wallet;
}

export function BorrowerTabs({
  dues,
  payments,
}: {
  dues: DueLine[];
  payments: PaymentItem[];
}) {
  const [tab, setTab] = useState<"dues" | "payments">("dues");
  const [open, setOpen] = useState(true);
  const [dueCount, setDueCount] = useState(STEP);
  const [payCount, setPayCount] = useState(STEP);

  const shownDues = dues.slice(0, dueCount);
  const shownPayments = payments.slice(0, payCount);
  const hasMoreDues = dueCount < dues.length;
  const hasMorePayments = payCount < payments.length;

  function collapse() {
    setOpen(false);
    setDueCount(STEP);
    setPayCount(STEP);
  }

  return (
    <section className="mt-3 overflow-hidden rounded-2xl border border-line bg-card shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)]">
      <div className="flex items-center gap-2 border-b border-line px-2.5 py-1.5 sm:px-3 sm:py-2">
        <button
          type="button"
          onClick={() => {
            setTab("dues");
            setOpen(true);
          }}
          className={`inline-flex min-h-8 flex-1 items-center justify-center gap-1 rounded-full px-2 text-[11px] font-semibold transition sm:min-h-9 sm:px-2.5 sm:text-xs ${
            tab === "dues" ? "bg-green text-white" : "bg-paper text-muted"
          }`}
        >
          <Clock3 size={13} strokeWidth={2.2} aria-hidden />
          Dues
        </button>
        <button
          type="button"
          onClick={() => {
            setTab("payments");
            setOpen(true);
          }}
          className={`inline-flex min-h-8 flex-1 items-center justify-center gap-1 rounded-full px-2 text-[11px] font-semibold transition sm:min-h-9 sm:px-2.5 sm:text-xs ${
            tab === "payments" ? "bg-green text-white" : "bg-paper text-muted"
          }`}
        >
          <CircleDollarSign size={13} strokeWidth={2.2} aria-hidden />
          Payments
        </button>
        {!open && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={false}
            aria-label="Expand"
            className="inline-flex min-h-8 min-w-8 shrink-0 items-center justify-center rounded-full text-green hover:bg-green/10 sm:min-h-9 sm:min-w-9"
          >
            <ChevronsUpDown size={15} />
          </button>
        )}
      </div>

      {open && tab === "dues" && (
        <>
          <ul className="divide-y divide-line">
            {dues.length === 0 ? (
              <li className="px-2.5 py-2 text-[11px] text-muted sm:px-3 sm:py-2.5 sm:text-xs">None</li>
            ) : (
              shownDues.map((item) => (
                <li key={`${item.href}-${item.dueOn}-${item.amount}`}>
                  <Link
                    href={item.href}
                    className="flex min-h-9 items-center justify-between gap-2 px-2.5 py-2 text-[11px] active:bg-paper/70 sm:min-h-10 sm:gap-2.5 sm:px-3 sm:py-2.5 sm:text-xs"
                  >
                    <span className="font-semibold">{formatINR(item.amount)}</span>
                    <span className="text-[10px] text-muted sm:text-[11px]">
                      {formatDate(item.dueOn)}
                    </span>
                  </Link>
                </li>
              ))
            )}
          </ul>
          {dues.length > 0 && (
            <div className="grid min-h-9 grid-cols-2 border-t border-line sm:min-h-10">
              {hasMoreDues ? (
                <button
                  type="button"
                  onClick={() => setDueCount((value) => value + STEP)}
                  className="inline-flex min-h-9 items-center justify-center gap-1 text-[11px] font-semibold text-green sm:min-h-10 sm:text-xs"
                >
                  More
                  <ChevronDown size={13} aria-hidden />
                </button>
              ) : (
                <span className="min-h-9 sm:min-h-10" />
              )}
              <button
                type="button"
                onClick={collapse}
                className="inline-flex min-h-9 items-center justify-center gap-1 border-l border-line text-[11px] font-semibold text-green sm:min-h-10 sm:text-xs"
              >
                <ChevronsDownUp size={13} aria-hidden />
                Collapse
              </button>
            </div>
          )}
        </>
      )}

      {open && tab === "payments" && (
        <>
          <ul className="divide-y divide-line">
            {payments.length === 0 ? (
              <li className="px-2.5 py-2 text-[11px] text-muted sm:px-3 sm:py-2.5 sm:text-xs">None</li>
            ) : (
              shownPayments.map((payment) => (
                <li key={payment.id}>
                  <Link
                    href={`/records/${payment.loanId}`}
                    className="flex min-h-9 items-center gap-2 px-2.5 py-2 text-[11px] active:bg-paper/70 sm:min-h-10 sm:gap-2.5 sm:px-3 sm:py-2.5 sm:text-xs"
                  >
                    <IconWell
                      icon={paymentIcon(payment.kind)}
                      tone={payment.kind === "interest" ? "copper" : "soft"}
                      size="sm"
                    />
                    <span className="min-w-0 flex-1 truncate text-[10px] text-muted sm:text-[11px]">
                      {paymentLabel(payment.kind)} · {formatDate(payment.paidOn)}
                    </span>
                    <span className="shrink-0 font-semibold">{formatINR(payment.amount)}</span>
                  </Link>
                </li>
              ))
            )}
          </ul>
          {payments.length > 0 && (
            <div className="grid min-h-9 grid-cols-2 border-t border-line sm:min-h-10">
              {hasMorePayments ? (
                <button
                  type="button"
                  onClick={() => setPayCount((value) => value + STEP)}
                  className="inline-flex min-h-9 items-center justify-center gap-1 text-[11px] font-semibold text-green sm:min-h-10 sm:text-xs"
                >
                  More
                  <ChevronDown size={13} aria-hidden />
                </button>
              ) : (
                <span className="min-h-9 sm:min-h-10" />
              )}
              <button
                type="button"
                onClick={collapse}
                className="inline-flex min-h-9 items-center justify-center gap-1 border-l border-line text-[11px] font-semibold text-green sm:min-h-10 sm:text-xs"
              >
                <ChevronsDownUp size={13} aria-hidden />
                Collapse
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
