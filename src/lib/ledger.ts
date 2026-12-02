import { cache } from "react";
import { getDb } from "@/lib/db";
import {
  asDate,
  asRate,
  isOpen,
  monthlyInterest,
  rupees,
  todayISO,
} from "@/lib/format";
import { isUuid } from "@/lib/parse";

export type Borrower = {
  id: string;
  name: string;
  phone: string | null;
  notes: string | null;
};

export type Loan = {
  id: string;
  borrowerId: string;
  borrowerName: string;
  borrowerPhone: string | null;
  principal: number;
  monthlyRate: number;
  borrowerRate: number;
  placement: "self" | "other" | null;
  placementName: string | null;
  givenOn: string;
  notes: string | null;
  borrowerNotes: string | null;
  principalPaid: number;
  interestPaid: number;
  outstanding: number;
  monthlyInterest: number;
  borrowerMonthlyInterest: number;
};

export type PaymentKind = "interest" | "principal" | "partial";

export type Payment = {
  id: string;
  loanId: string;
  borrowerId: string;
  borrowerName: string;
  kind: PaymentKind;
  amount: number;
  paidOn: string;
  notes: string | null;
};

export type PersonSummary = {
  id: string;
  name: string;
  phone: string | null;
  notes: string | null;
  loanCount: number;
  openLoanCount: number;
  given: number;
  returned: number;
  outstanding: number;
  monthlyInterest: number;
  interestCollected: number;
};

export type Dashboard = {
  today: string;
  monthLabel: string;
  outstanding: number;
  monthlyInterest: number;
  givenTotal: number;
  returnedTotal: number;
  interestThisMonth: number;
  principalThisMonth: number;
  interestAllTime: number;
  openCount: number;
  people: PersonSummary[];
  loans: Loan[];
  payments: Payment[];
  recent: Payment[];
};

type LoanRow = {
  id: string;
  borrower_id: string;
  borrower_name: string;
  borrower_phone: string | null;
  principal: unknown;
  monthly_rate: unknown;
  borrower_rate: unknown;
  placement: string | null;
  placement_name: string | null;
  given_on: unknown;
  notes: string | null;
  borrower_notes: string | null;
  principal_paid: unknown;
  interest_paid: unknown;
};

const loanSelect = `
  SELECT
    l.id,
    l.borrower_id,
    b.name AS borrower_name,
    b.phone AS borrower_phone,
    l.principal::float8 AS principal,
    l.monthly_rate::float8 AS monthly_rate,
    COALESCE(l.borrower_rate, 0)::float8 AS borrower_rate,
    l.placement,
    l.placement_name,
    l.given_on::text AS given_on,
    l.notes,
    l.borrower_notes,
    COALESCE(pp.paid, 0)::float8 AS principal_paid,
    COALESCE(ip.paid, 0)::float8 AS interest_paid
  FROM loans l
  JOIN borrowers b ON b.id = l.borrower_id
  LEFT JOIN (
    SELECT loan_id, SUM(amount) AS paid
    FROM payments
    WHERE kind IN ('principal', 'partial')
    GROUP BY loan_id
  ) pp ON pp.loan_id = l.id
  LEFT JOIN (
    SELECT loan_id, SUM(amount) AS paid
    FROM payments
    WHERE kind = 'interest'
    GROUP BY loan_id
  ) ip ON ip.loan_id = l.id
`;

function mapLoan(row: LoanRow): Loan {
  const principal = rupees(row.principal);
  const principalPaid = rupees(row.principal_paid);
  const outstanding = Math.max(0, rupees(principal - principalPaid));
  const monthlyRate = asRate(row.monthly_rate);
  const borrowerRate = asRate(row.borrower_rate);
  const open = isOpen(outstanding);
  const placement =
    row.placement === "self" || row.placement === "other" ? row.placement : null;
  return {
    id: row.id,
    borrowerId: row.borrower_id,
    borrowerName: row.borrower_name,
    borrowerPhone: row.borrower_phone,
    principal,
    monthlyRate,
    borrowerRate,
    placement,
    placementName: row.placement_name,
    givenOn: asDate(row.given_on),
    notes: row.notes,
    borrowerNotes: row.borrower_notes,
    principalPaid,
    interestPaid: rupees(row.interest_paid),
    outstanding,
    monthlyInterest: open ? monthlyInterest(outstanding, monthlyRate) : 0,
    borrowerMonthlyInterest: open ? monthlyInterest(outstanding, borrowerRate) : 0,
  };
}

function summarize(borrowers: Borrower[], loans: Loan[]) {
  const people = new Map<string, PersonSummary>();
  for (const borrower of borrowers) {
    people.set(borrower.id, {
      id: borrower.id,
      name: borrower.name,
      phone: borrower.phone,
      notes: borrower.notes,
      loanCount: 0,
      openLoanCount: 0,
      given: 0,
      returned: 0,
      outstanding: 0,
      monthlyInterest: 0,
      interestCollected: 0,
    });
  }

  for (const loan of loans) {
    const person = people.get(loan.borrowerId);
    if (!person) continue;
    person.loanCount += 1;
    person.given = rupees(person.given + loan.principal);
    person.returned = rupees(person.returned + loan.principalPaid);
    person.outstanding = rupees(person.outstanding + loan.outstanding);
    person.interestCollected = rupees(person.interestCollected + loan.interestPaid);
    if (isOpen(loan.outstanding)) {
      person.openLoanCount += 1;
      person.monthlyInterest = rupees(person.monthlyInterest + loan.monthlyInterest);
    }
  }

  return [...people.values()].sort((a, b) => {
    if (b.monthlyInterest !== a.monthlyInterest) {
      return b.monthlyInterest - a.monthlyInterest;
    }
    if (b.outstanding !== a.outstanding) return b.outstanding - a.outstanding;
    return a.name.localeCompare(b.name);
  });
}

async function listBorrowers(borrowerId?: string) {
  const db = await getDb();
  const params: unknown[] = [];
  let where = "";
  if (borrowerId) {
    params.push(borrowerId);
    where = `WHERE id = $1::uuid`;
  }
  const rows = await db.query<Borrower & { notes: string | null }>(
    `SELECT id, name, phone, notes
     FROM borrowers
     ${where}
     ORDER BY lower(name)`,
    params,
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    phone: row.phone,
    notes: row.notes,
  }));
}

async function listLoans(filter?: { borrowerId?: string; loanId?: string }) {
  const db = await getDb();
  const clauses: string[] = [];
  const params: unknown[] = [];
  if (filter?.borrowerId) {
    params.push(filter.borrowerId);
    clauses.push(`l.borrower_id = $${params.length}::uuid`);
  }
  if (filter?.loanId) {
    params.push(filter.loanId);
    clauses.push(`l.id = $${params.length}::uuid`);
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const rows = await db.query<LoanRow>(
    `${loanSelect} ${where} ORDER BY l.given_on DESC, l.created_at DESC`,
    params,
  );
  return rows.map(mapLoan);
}

export const getBorrower = cache(async (id: string) => {
  if (!isUuid(id)) return null;
  const db = await getDb();
  const rows = await db.query<Borrower>(
    `SELECT id, name, phone, notes FROM borrowers WHERE id = $1::uuid`,
    [id],
  );
  return rows[0] ?? null;
});

export async function findBorrowerByName(name: string) {
  const db = await getDb();
  const rows = await db.query<Borrower>(
    `SELECT id, name, phone, notes
     FROM borrowers
     WHERE lower(name) = lower($1)
     LIMIT 1`,
    [name],
  );
  return rows[0] ?? null;
}

export const getLoan = cache(async (id: string) => {
  if (!isUuid(id)) return null;
  const loans = await listLoans({ loanId: id });
  return loans[0] ?? null;
});

export async function getPaymentContext(id: string) {
  if (!isUuid(id)) return null;
  const db = await getDb();
  const rows = await db.query<{ borrower_id: string }>(
    `SELECT l.borrower_id
     FROM payments p
     JOIN loans l ON l.id = p.loan_id
     WHERE p.id = $1::uuid`,
    [id],
  );
  const row = rows[0];
  return row ? { borrowerId: row.borrower_id } : null;
}

async function listPayments(filter?: { borrowerId?: string; loanId?: string }) {
  const db = await getDb();
  const clauses: string[] = [];
  const params: unknown[] = [];
  if (filter?.borrowerId) {
    params.push(filter.borrowerId);
    clauses.push(`b.id = $${params.length}::uuid`);
  }
  if (filter?.loanId) {
    params.push(filter.loanId);
    clauses.push(`p.loan_id = $${params.length}::uuid`);
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const rows = await db.query<{
    id: string;
    loan_id: string;
    borrower_id: string;
    borrower_name: string;
    kind: string;
    amount: unknown;
    paid_on: unknown;
    notes: string | null;
  }>(
    `SELECT
       p.id,
       p.loan_id,
       b.id AS borrower_id,
       b.name AS borrower_name,
       p.kind,
       p.amount::float8 AS amount,
       p.paid_on::text AS paid_on,
       p.notes
     FROM payments p
     JOIN loans l ON l.id = p.loan_id
     JOIN borrowers b ON b.id = l.borrower_id
     ${where}
     ORDER BY p.paid_on DESC, p.created_at DESC`,
    params,
  );
  return rows.map(mapPayment);
}

function mapPayment(row: {
  id: string;
  loan_id: string;
  borrower_id: string;
  borrower_name: string;
  kind: string;
  amount: unknown;
  paid_on: unknown;
  notes: string | null;
}): Payment {
  return {
    id: row.id,
    loanId: row.loan_id,
    borrowerId: row.borrower_id,
    borrowerName: row.borrower_name,
    kind:
      row.kind === "principal"
        ? "principal"
        : row.kind === "partial"
          ? "partial"
          : "interest",
    amount: rupees(row.amount),
    paidOn: asDate(row.paid_on),
    notes: row.notes,
  };
}

export const getDashboard = cache(async (borrowerId?: string): Promise<Dashboard> => {
  const today = todayISO();
  const [borrowers, loans, payments] = await Promise.all([
    listBorrowers(borrowerId),
    listLoans(borrowerId ? { borrowerId } : undefined),
    listPayments(borrowerId ? { borrowerId } : undefined),
  ]);

  const people = summarize(borrowers, loans);
  const openLoans = loans.filter((loan) => isOpen(loan.outstanding));

  return {
    today,
    monthLabel: today.slice(0, 7),
    outstanding: rupees(loans.reduce((sum, loan) => sum + loan.outstanding, 0)),
    monthlyInterest: rupees(
      openLoans.reduce((sum, loan) => sum + loan.monthlyInterest, 0),
    ),
    givenTotal: rupees(loans.reduce((sum, loan) => sum + loan.principal, 0)),
    returnedTotal: rupees(loans.reduce((sum, loan) => sum + loan.principalPaid, 0)),
    interestThisMonth: 0,
    principalThisMonth: 0,
    interestAllTime: rupees(loans.reduce((sum, loan) => sum + loan.interestPaid, 0)),
    openCount: openLoans.length,
    people,
    loans,
    payments,
    recent: payments.slice(0, 8),
  };
});

export const listPeopleOptions = cache(async () => {
  const people = await listBorrowers();
  return people.map((person) => ({
    id: person.id,
    name: person.name,
    phone: person.phone,
  }));
});

export const getPersonLedger = cache(async (id: string) => {
  if (!isUuid(id)) return null;
  const [borrower, loans, payments] = await Promise.all([
    getBorrower(id),
    listLoans({ borrowerId: id }),
    listPayments({ borrowerId: id }),
  ]);
  if (!borrower) return null;
  const [summary] = summarize([borrower], loans);
  const ordered = [...loans].sort((a, b) => {
    const aOpen = isOpen(a.outstanding) ? 0 : 1;
    const bOpen = isOpen(b.outstanding) ? 0 : 1;
    if (aOpen !== bOpen) return aOpen - bOpen;
    return b.givenOn.localeCompare(a.givenOn);
  });
  return { borrower, summary, loans: ordered, payments, today: todayISO() };
});

export const getLoanRecord = cache(async (id: string) => {
  if (!isUuid(id)) return null;
  const [loan, payments] = await Promise.all([
    getLoan(id),
    listPayments({ loanId: id }),
  ]);
  if (!loan) return null;
  return { loan, payments, today: todayISO() };
});

export async function insertBorrower(input: {
  name: string;
  phone: string | null;
  notes?: string | null;
}) {
  const db = await getDb();
  const id = crypto.randomUUID();
  await db.query(
    `INSERT INTO borrowers (id, name, phone, notes) VALUES ($1::uuid, $2, $3, $4)`,
    [id, input.name, input.phone, input.notes ?? null],
  );
  return id;
}

export async function insertLoan(input: {
  borrowerId: string;
  principal: number;
  monthlyRate: number;
  borrowerRate: number;
  placement: "self" | "other" | null;
  placementName: string | null;
  givenOn: string;
  notes: string | null;
}) {
  const db = await getDb();
  const id = crypto.randomUUID();
  await db.query(
    `INSERT INTO loans (id, borrower_id, principal, monthly_rate, borrower_rate, placement, placement_name, given_on, notes)
     VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6, $7, $8::date, $9)`,
    [
      id,
      input.borrowerId,
      input.principal,
      input.monthlyRate,
      input.borrowerRate,
      input.placement,
      input.placementName,
      input.givenOn,
      input.notes,
    ],
  );
  return id;
}

export async function insertPayment(input: {
  loanId: string;
  kind: PaymentKind;
  amount: number;
  paidOn: string;
  notes: string | null;
}) {
  const db = await getDb();
  const id = crypto.randomUUID();
  await db.query(
    `INSERT INTO payments (id, loan_id, kind, amount, paid_on, notes)
     VALUES ($1::uuid, $2::uuid, $3, $4, $5::date, $6)`,
    [id, input.loanId, input.kind, input.amount, input.paidOn, input.notes],
  );
  return id;
}

export async function saveBorrower(input: {
  id: string;
  name: string;
  phone: string | null;
  notes: string | null;
}) {
  const db = await getDb();
  await db.query(
    `UPDATE borrowers SET name = $2, phone = $3, notes = $4 WHERE id = $1::uuid`,
    [input.id, input.name, input.phone, input.notes],
  );
}

export async function saveLoan(input: {
  id: string;
  principal: number;
  monthlyRate: number;
  borrowerRate: number;
  placement: "self" | "other" | null;
  placementName: string | null;
  givenOn: string;
  notes: string | null;
}) {
  const db = await getDb();
  await db.query(
    `UPDATE loans
     SET principal = $2, monthly_rate = $3, borrower_rate = $4, placement = $5,
         placement_name = $6, given_on = $7::date, notes = $8
     WHERE id = $1::uuid`,
    [
      input.id,
      input.principal,
      input.monthlyRate,
      input.borrowerRate,
      input.placement,
      input.placementName,
      input.givenOn,
      input.notes,
    ],
  );
}

export async function saveLoanNotes(input: { id: string; notes: string | null }) {
  const db = await getDb();
  await db.query(`UPDATE loans SET notes = $2 WHERE id = $1::uuid`, [
    input.id,
    input.notes,
  ]);
}

export async function saveLoanBorrowerNotes(input: {
  id: string;
  notes: string | null;
}) {
  const db = await getDb();
  await db.query(`UPDATE loans SET borrower_notes = $2 WHERE id = $1::uuid`, [
    input.id,
    input.notes,
  ]);
}

export async function saveLoanPlacement(input: {
  id: string;
  placement: "self" | "other" | null;
  placementName: string | null;
  borrowerRate?: number;
}) {
  const db = await getDb();
  if (input.borrowerRate == null) {
    await db.query(
      `UPDATE loans SET placement = $2, placement_name = $3 WHERE id = $1::uuid`,
      [input.id, input.placement, input.placementName],
    );
    return;
  }
  await db.query(
    `UPDATE loans
     SET placement = $2, placement_name = $3, borrower_rate = $4
     WHERE id = $1::uuid`,
    [input.id, input.placement, input.placementName, input.borrowerRate],
  );
}

export async function removePayment(id: string) {
  const db = await getDb();
  await db.query(`DELETE FROM payments WHERE id = $1::uuid`, [id]);
}

export async function removeLoan(id: string) {
  const db = await getDb();
  await db.query(`DELETE FROM loans WHERE id = $1::uuid`, [id]);
}

export async function removeBorrower(id: string) {
  const db = await getDb();
  await db.query(`DELETE FROM borrowers WHERE id = $1::uuid`, [id]);
}
