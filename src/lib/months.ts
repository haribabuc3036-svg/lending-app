import {
  addMonths,
  formatDate,
  formatDayMonth,
  formatINR,
  formatRate,
  isOpen,
  monthlyInterest,
  rupees,
} from "@/lib/format";

export type MonthStatus = "none" | "due" | "partial" | "paid";

export type MonthColumn = {
  key: string;
  month: string;
  year: string;
  current: boolean;
};

export type InterestMark = {
  loanId: string;
  dueOn: string;
};

export type InterestClear = {
  loanId: string;
  paymentIds: string[];
};

export type MonthCell = {
  due: number;
  paid: number;
  status: MonthStatus;
  href: string;
  dueOn: string | null;
  dueDates: string[];
  dueText: string;
  current: boolean;
  marks: InterestMark[];
  clears: InterestClear[];
};

export type NextBill = {
  amount: number;
  dueOn: string;
  dueText: string;
};

export type MonthRow = {
  key: string;
  personId: string;
  loanId: string | null;
  title: string;
  detail: string;
  href: string;
  principal: number;
  principalPaid: number;
  outstanding: number;
  rateText: string | null;
  cells: MonthCell[];
};

type MonthLoan = {
  id: string;
  borrowerId: string;
  borrowerName: string;
  principal: number;
  monthlyRate: number;
  borrowerRate: number;
  givenOn: string;
  principalPaid: number;
  outstanding: number;
  monthlyInterest: number;
};

type MonthPayment = {
  id: string;
  loanId: string;
  borrowerId: string;
  kind: "interest" | "principal" | "partial";
  amount: number;
  paidOn: string;
};

function monthKey(iso: string) {
  return iso.slice(0, 7);
}

function shiftMonth(key: string, amount: number) {
  const [year, month] = key.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + amount, 1));
  const nextYear = date.getUTCFullYear();
  const nextMonth = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${nextYear}-${nextMonth}`;
}

function monthsThrough(start: string, end: string) {
  const keys: string[] = [];
  let cursor = start;
  while (cursor <= end && keys.length < 60) {
    keys.push(cursor);
    cursor = shiftMonth(cursor, 1);
  }
  return keys;
}

function columnFor(key: string, current: string): MonthColumn {
  const [year, month] = key.split("-").map(Number);
  const label = new Intl.DateTimeFormat("en-IN", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
  const [monthName, yearName] = label.split(" ");
  return {
    key,
    month: monthName || label,
    year: yearName || String(year).slice(2),
    current: key === current,
  };
}

function covers(paid: number, due: number) {
  return Math.round(paid * 100) >= Math.round(due * 100);
}

function statusFor(due: number, paid: number): MonthStatus {
  if (due < 0.01) return "none";
  if (covers(paid, due)) return "paid";
  if (paid >= 0.01) return "partial";
  return "due";
}

function monthOffset(from: string, to: string) {
  const [fromYear, fromMonth] = from.split("-").map(Number);
  const [toYear, toMonth] = to.split("-").map(Number);
  return (toYear - fromYear) * 12 + (toMonth - fromMonth);
}

function isPrincipalKind(kind: MonthPayment["kind"]) {
  return kind === "principal" || kind === "partial";
}

function principalBeforeDate(payments: MonthPayment[], date: string) {
  return rupees(
    payments
      .filter((payment) => isPrincipalKind(payment.kind) && payment.paidOn < date)
      .reduce((sum, payment) => sum + payment.amount, 0),
  );
}

function emptyCell(href: string, current: boolean): MonthCell {
  return {
    due: 0,
    paid: 0,
    status: "none",
    href,
    dueOn: null,
    dueDates: [],
    dueText: "",
    current,
    marks: [],
    clears: [],
  };
}

function interestInMonth(payments: MonthPayment[], month: string) {
  return payments.filter(
    (payment) => payment.kind === "interest" && monthKey(payment.paidOn) === month,
  );
}

function loanCell(
  loan: MonthLoan,
  payments: MonthPayment[],
  month: string,
  current: string,
  href: string,
): MonthCell {
  const currentMonth = month === current;
  const offset = monthOffset(monthKey(loan.givenOn), month);
  if (offset < 1) return emptyCell(href, currentMonth);

  const dueOn = addMonths(loan.givenOn, offset);
  const outstanding = Math.max(0, rupees(loan.principal - principalBeforeDate(payments, dueOn)));
  const due = isOpen(outstanding) ? monthlyInterest(outstanding, loan.monthlyRate) : 0;
  const interest = interestInMonth(payments, month);
  const paid = rupees(interest.reduce((sum, payment) => sum + payment.amount, 0));
  const remaining = rupees(Math.max(0, due - paid));
  const status = statusFor(due, paid);

  return {
    due,
    paid,
    status,
    href,
    dueOn,
    dueDates: [dueOn],
    dueText: formatDayMonth(dueOn),
    current: currentMonth,
    marks: remaining >= 0.01 ? [{ loanId: loan.id, dueOn }] : [],
    clears:
      status === "paid" ? [{ loanId: loan.id, paymentIds: interest.map((payment) => payment.id) }] : [],
  };
}

function combineCells(cells: MonthCell[], href: string): MonthCell {
  const due = rupees(cells.reduce((sum, cell) => sum + cell.due, 0));
  const paid = rupees(cells.reduce((sum, cell) => sum + cell.paid, 0));
  const dates = [...new Set(cells.flatMap((cell) => cell.dueDates))].sort();
  return {
    due,
    paid,
    status: statusFor(due, paid),
    href,
    dueOn: dates[0] ?? null,
    dueDates: dates,
    dueText: dates.map((date) => formatDayMonth(date)).join(", "),
    current: cells.some((cell) => cell.current),
    marks: cells.flatMap((cell) => cell.marks),
    clears: cells.flatMap((cell) => cell.clears),
  };
}

export function sumMonthCells(rows: MonthRow[]): MonthCell[] {
  if (rows.length === 0) return [];
  return rows[0].cells.map((_, index) =>
    combineCells(
      rows.map((row) => row.cells[index]),
      "#months",
    ),
  );
}

function paymentsByLoan(payments: MonthPayment[]) {
  const map = new Map<string, MonthPayment[]>();
  for (const payment of payments) {
    const list = map.get(payment.loanId);
    if (list) list.push(payment);
    else map.set(payment.loanId, [payment]);
  }
  return map;
}

export function buildMonthTable(
  loans: MonthLoan[],
  payments: MonthPayment[],
  today: string,
  mode: "person" | "loan",
  options?: { showBorrowerRate?: boolean },
): { columns: MonthColumn[]; rows: MonthRow[] } {
  const showBorrowerRate = options?.showBorrowerRate !== false;
  if (loans.length === 0) return { columns: [], rows: [] };

  const current = monthKey(today);
  const earliest = loans.reduce(
    (min, loan) => (monthKey(loan.givenOn) < min ? monthKey(loan.givenOn) : min),
    monthKey(loans[0].givenOn),
  );
  const horizon = shiftMonth(current < earliest ? earliest : current, 2);
  const keys = monthsThrough(earliest, horizon);
  const columns = keys.map((key) => columnFor(key, current));
  const byLoan = paymentsByLoan(payments);

  if (mode === "loan") {
    const rows = loans.map((loan) => {
      const loanPayments = byLoan.get(loan.id) ?? [];
      return {
        key: loan.id,
        personId: loan.borrowerId,
        loanId: loan.id,
        title: formatDate(loan.givenOn),
        detail: `${formatINR(loan.principal)} · ${formatRate(loan.monthlyRate)}${
          showBorrowerRate && loan.borrowerRate > 0
            ? ` · they ${formatRate(loan.borrowerRate)}`
            : ""
        }`,
        href: `/records/${loan.id}`,
        principal: loan.principal,
        principalPaid: loan.principalPaid,
        outstanding: loan.outstanding,
        rateText:
          showBorrowerRate && loan.borrowerRate > 0
            ? `${formatRate(loan.monthlyRate)} · they ${formatRate(loan.borrowerRate)}`
            : formatRate(loan.monthlyRate),
        cells: keys.map((month) => {
          const interest = interestInMonth(loanPayments, month);
          const href = `/records/${loan.id}`;
          return loanCell(loan, loanPayments, month, current, href);
        }),
      };
    });
    rows.sort(compareRowsByDueDate);
    return { columns, rows };
  }

  const people = new Map<string, MonthLoan[]>();
  for (const loan of loans) {
    const group = people.get(loan.borrowerId) ?? [];
    group.push(loan);
    people.set(loan.borrowerId, group);
  }

  const rows = [...people.entries()].map(([personId, personLoans]) => {
    const name = personLoans[0]?.borrowerName ?? "Person";
    const personPaymentLists = personLoans.map((loan) => byLoan.get(loan.id) ?? []);
    const cells = keys.map((month) => {
      const monthCells = personLoans.map((loan, index) =>
        loanCell(loan, personPaymentLists[index], month, current, ""),
      );
      const interest = personPaymentLists.flatMap((loanPayments) =>
        interestInMonth(loanPayments, month),
      );
      const href =
        interest.length === 1
          ? `/people/${personId}#payment-${interest[0].id}`
          : `/people/${personId}#months`;
      return combineCells(monthCells, href);
    });
    return {
      key: personId,
      personId,
      loanId: null,
      title: name,
      detail: `${personLoans.length} ${personLoans.length === 1 ? "record" : "records"}`,
      href: `/people/${personId}#months`,
      principal: rupees(personLoans.reduce((sum, loan) => sum + loan.principal, 0)),
      principalPaid: rupees(personLoans.reduce((sum, loan) => sum + loan.principalPaid, 0)),
      outstanding: rupees(personLoans.reduce((sum, loan) => sum + loan.outstanding, 0)),
      rateText: null,
      cells,
    };
  });

  rows.sort(compareRowsByDueDate);

  return { columns, rows };
}

/** Prefer this month's due date (paid or unpaid), else the next one after. */
function sortDueOn(row: MonthRow) {
  const current = row.cells.find((cell) => cell.current);
  if (current?.dueOn && current.status !== "none") {
    return current.dueOn;
  }

  let earliest: string | null = null;
  for (const cell of row.cells) {
    if (!cell.dueOn || cell.status === "none") continue;
    if (current && cell.dueOn < (current.dueOn ?? "9999-99-99")) continue;
    if (!earliest || cell.dueOn < earliest) earliest = cell.dueOn;
  }
  if (earliest) return earliest;

  for (const cell of row.cells) {
    if (!cell.dueOn || cell.status === "none") continue;
    if (!earliest || cell.dueOn < earliest) earliest = cell.dueOn;
  }
  return earliest;
}

function compareRowsByDueDate(a: MonthRow, b: MonthRow) {
  const aDue = sortDueOn(a);
  const bDue = sortDueOn(b);
  if (aDue && bDue && aDue !== bDue) return aDue.localeCompare(bDue);
  if (aDue && !bDue) return -1;
  if (!aDue && bDue) return 1;
  return a.title.localeCompare(b.title);
}

export function nextBill(rows: MonthRow[], today: string): NextBill | null {
  if (rows.length === 0) return null;
  const currentIndex = rows[0].cells.findIndex((cell) => cell.current);
  const index = currentIndex >= 0 ? currentIndex : 0;
  const month = today.slice(0, 7);
  const open = rows
    .map((row) => row.cells[index])
    .filter((cell) => cell && (cell.status === "due" || cell.status === "partial"));
  const dates = [
    ...new Set(
      open.flatMap((cell) =>
        cell.marks.map((mark) => mark.dueOn).filter((date) => date.slice(0, 7) === month),
      ),
    ),
  ].sort();
  if (!dates[0]) return null;
  const amount = rupees(
    open.reduce((sum, cell) => sum + Math.max(0, cell.due - cell.paid), 0),
  );
  if (amount < 0.01) return null;
  return {
    amount,
    dueOn: dates[0],
    dueText: dates.map((date) => formatDate(date)).join(" and "),
  };
}

export type DueLine = {
  name: string;
  amount: number;
  dueOn: string;
  href: string;
};

export function upcomingDues(
  loans: MonthLoan[],
  payments: MonthPayment[],
  today: string,
  limit = 60,
): DueLine[] {
  const items: DueLine[] = [];
  const end = shiftMonth(monthKey(today), 24);
  for (const loan of loans) {
    if (!isOpen(loan.outstanding)) continue;
    const loanPayments = payments.filter((payment) => payment.loanId === loan.id);
    let month = shiftMonth(monthKey(loan.givenOn), 1);
    const last = end < month ? month : end;
    while (month <= last) {
      const cell = loanCell(loan, loanPayments, month, monthKey(today), "");
      const remaining = rupees(Math.max(0, cell.due - cell.paid));
      if (remaining >= 0.01 && cell.dueOn) {
        items.push({
          name: loan.borrowerName,
          amount: remaining,
          dueOn: cell.dueOn,
          href: `/records/${loan.id}`,
        });
      }
      month = shiftMonth(month, 1);
    }
  }
  const sorted = items.sort(
    (a, b) => a.dueOn.localeCompare(b.dueOn) || a.name.localeCompare(b.name),
  );
  return limit > 0 ? sorted.slice(0, limit) : sorted;
}

export function nextInterestDue(
  loan: MonthLoan,
  payments: MonthPayment[],
  today: string,
) {
  const loanPayments = payments.filter((payment) => payment.loanId === loan.id);
  const start = shiftMonth(monthKey(loan.givenOn), 1);
  const end = shiftMonth(monthKey(today), 2);
  let month = start;
  const last = end < start ? start : end;
  while (month <= last) {
    const cell = loanCell(loan, loanPayments, month, monthKey(today), "");
    const remaining = rupees(cell.due - cell.paid);
    if (remaining >= 0.01 && cell.dueOn) {
      return { amount: remaining, dueOn: cell.dueOn };
    }
    month = shiftMonth(month, 1);
  }
  return null;
}

export function interestRemainingOn(
  loan: MonthLoan,
  payments: MonthPayment[],
  dueOn: string,
) {
  const month = dueOn.slice(0, 7);
  const cell = loanCell(
    loan,
    payments.filter((payment) => payment.loanId === loan.id),
    month,
    month,
    "",
  );
  if (cell.dueOn !== dueOn) return 0;
  return rupees(Math.max(0, cell.due - cell.paid));
}
