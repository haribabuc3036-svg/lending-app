"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronDown,
  ChevronsDownUp,
  CircleDollarSign,
  Percent,
  Wallet,
} from "lucide-react";
import { IconWell } from "@/components/icons";
import { formatDate, formatINR, paymentLabel } from "@/lib/format";

type PaymentItem = {
  id: string;
  loanId: string;
  borrowerName: string;
  kind: "interest" | "principal" | "partial";
  amount: number;
  paidOn: string;
};

type TakenItem = {
  id: string;
  borrowerName: string;
  principal: number;
  givenOn: string;
};

function paymentIcon(kind: PaymentItem["kind"]) {
  if (kind === "interest") return Percent;
  if (kind === "partial") return ArrowDownLeft;
  return Wallet;
}

const STEP = 10;

const rowClass =
  "flex min-h-9 items-center gap-2 px-2.5 py-2 text-[11px] active:bg-paper/70 sm:min-h-10 sm:gap-2.5 sm:px-3 sm:py-2.5 sm:text-xs";

export function ActivityTabs({
  payments,
  taken,
}: {
  payments: PaymentItem[];
  taken: TakenItem[];
}) {
  const [tab, setTab] = useState<"payments" | "taken">("payments");
  const [payCount, setPayCount] = useState(STEP);
  const [takenCount, setTakenCount] = useState(STEP);
  const count = tab === "payments" ? payCount : takenCount;
  const total = tab === "payments" ? payments.length : taken.length;
  const shownPayments = payments.slice(0, payCount);
  const shownTaken = taken.slice(0, takenCount);
  const hasMore = count < total;
  const expanded = count > STEP;

  function showMore() {
    if (tab === "payments") setPayCount((value) => value + STEP);
    else setTakenCount((value) => value + STEP);
  }

  function collapse() {
    if (tab === "payments") setPayCount(STEP);
    else setTakenCount(STEP);
  }

  return (
    <section id="payments">
      <div className="mb-1.5 flex items-center gap-1.5 sm:mb-2">
        <button
          type="button"
          onClick={() => setTab("payments")}
          className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold transition sm:min-h-9 sm:px-3 sm:text-xs ${
            tab === "payments" ? "bg-green text-white" : "bg-paper text-muted"
          }`}
        >
          <CircleDollarSign size={13} strokeWidth={2.2} aria-hidden />
          Payments
        </button>
        <button
          type="button"
          onClick={() => setTab("taken")}
          className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold transition sm:min-h-9 sm:px-3 sm:text-xs ${
            tab === "taken" ? "bg-green text-white" : "bg-paper text-muted"
          }`}
        >
          <ArrowUpRight size={13} strokeWidth={2.2} aria-hidden />
          Taken
        </button>
      </div>
      {total === 0 ? (
        <p className="mt-1.5 text-[11px] text-muted sm:text-xs">None yet.</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-card shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)] sm:rounded-2xl">
          <ul className="divide-y divide-line/70">
            {tab === "payments"
              ? shownPayments.map((payment) => (
                  <li key={payment.id}>
                    <Link href={`/records/${payment.loanId}`} className={rowClass}>
                      <IconWell
                        icon={paymentIcon(payment.kind)}
                        tone={payment.kind === "interest" ? "copper" : "soft"}
                        size="sm"
                      />
                      <span className="min-w-0 flex-1 truncate">
                        <span className="font-medium">{payment.borrowerName}</span>
                        <span className="block text-[10px] text-muted sm:text-[11px]">
                          {paymentLabel(payment.kind)} · {formatDate(payment.paidOn)}
                        </span>
                      </span>
                      <span className="shrink-0 font-semibold">{formatINR(payment.amount)}</span>
                    </Link>
                  </li>
                ))
              : shownTaken.map((loan) => (
                  <li key={loan.id}>
                    <Link href={`/records/${loan.id}`} className={rowClass}>
                      <IconWell icon={ArrowUpRight} tone="soft" size="sm" />
                      <span className="min-w-0 flex-1 truncate">
                        <span className="font-medium">{loan.borrowerName}</span>
                        <span className="block text-[10px] text-muted sm:text-[11px]">
                          Taken · {formatDate(loan.givenOn)}
                        </span>
                      </span>
                      <span className="shrink-0 font-semibold">{formatINR(loan.principal)}</span>
                    </Link>
                  </li>
                ))}
          </ul>
          {(hasMore || expanded) && (
            <div className="grid min-h-9 grid-cols-2 border-t border-line sm:min-h-10">
              {hasMore ? (
                <button
                  type="button"
                  onClick={showMore}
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
                disabled={!expanded}
                className="inline-flex min-h-9 items-center justify-center gap-1 border-l border-line text-[11px] font-semibold text-green disabled:opacity-40 sm:min-h-10 sm:text-xs"
              >
                <ChevronsDownUp size={13} aria-hidden />
                Collapse
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
