"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminUsername, passwordsMatch } from "@/lib/auth";
import { formatINR } from "@/lib/format";
import { interestRemainingOn } from "@/lib/months";
import {
  findBorrowerByName,
  getBorrower,
  getLoan,
  getPaymentContext,
  getPersonLedger,
  insertBorrower,
  insertLoan,
  insertPayment,
  removeBorrower,
  removeLoan,
  removePayment,
  saveBorrower,
  saveLoan,
  saveLoanBorrowerNotes,
  saveLoanNotes,
  saveLoanPlacement,
} from "@/lib/ledger";
import {
  cleanName,
  isUuid,
  parseAmount,
  parseDate,
  parseNotes,
  parseOptionalRate,
  parsePassword,
  parsePhone,
  parsePlacement,
  parseRate,
  parseUsername,
  safeNextPath,
} from "@/lib/parse";
import { verifyPassword } from "@/lib/passwords";
import { clearSessionCookie, getActor, getSession, setSessionCookie } from "@/lib/session";
import {
  duplicateLoginKind,
  findUserById,
  findUserByUsername,
  findViewerByBorrower,
  hasDbAdmin,
  insertUser,
  removeViewer,
  saveViewerLogin,
} from "@/lib/users";

export type ActionState = { error: string | null };

const READ_ONLY = "This login can view the ledger. Only the admin can change it.";

function refresh(borrowerId?: string) {
  revalidatePath("/");
  revalidatePath("/logins");
  revalidatePath("/records/[id]", "page");
  if (borrowerId) revalidatePath(`/people/${borrowerId}`);
}

function redirectBack(formData: FormData, fallback: string): never {
  const raw = formData.get("returnTo");
  if (typeof raw === "string" && raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/login")) {
    redirect(raw);
  }
  redirect(fallback);
}

async function requireAdmin() {
  const actor = await getActor();
  return actor.role === "admin" ? actor : null;
}

export async function login(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const username = parseUsername(formData.get("username"));
  const password = typeof formData.get("password") === "string" ? String(formData.get("password")) : "";
  if (!username || !password) {
    return { error: "Enter your username and password." };
  }

  const user = await findUserByUsername(username);
  const passwordOk = user
    ? await verifyPassword(password, user.passwordHash)
    : await verifyPassword(password, "scrypt$00112233445566778899aabbccddeeff$00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff");

  if (user && passwordOk) {
    await setSessionCookie({ id: user.id, username: user.username, role: user.role });
    redirect(safeNextPath(formData.get("next")));
  }

  const envPassword = process.env.APP_PASSWORD;
  if (
    !user &&
    envPassword &&
    username === adminUsername() &&
    passwordsMatch(password, envPassword)
  ) {
    await setSessionCookie({
      id: "env-admin",
      username,
      role: "admin",
    });
    redirect(safeNextPath(formData.get("next")));
  }

  return { error: "That username or password does not match." };
}

export async function logout() {
  await clearSessionCookie();
  redirect("/login");
}

export async function saveAdminLogin(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await getSession();
  if (actor && actor.role !== "admin") return { error: READ_ONLY };
  if (process.env.APP_PASSWORD?.trim() || (await hasDbAdmin())) {
    return { error: "The admin login is already set." };
  }
  const username = parseUsername(formData.get("username"));
  const password = parsePassword(formData.get("password"));
  const confirm = typeof formData.get("confirm") === "string" ? formData.get("confirm") : "";
  if (!username) {
    return { error: "Use 3 to 32 letters or numbers. Start with a letter." };
  }
  if (!password) return { error: "Use at least 4 characters for the password." };
  if (password !== confirm) return { error: "Type the same password in both fields." };

  try {
    const id = await insertUser({ username, password, role: "admin" });
    await setSessionCookie({ id, username, role: "admin" });
  } catch (error) {
    if (duplicateLoginKind(error)) return { error: "That username is already used." };
    throw error;
  }
  redirect("/logins?notice=admin");
}

function loginFields(formData: FormData, passwordRequired: boolean) {
  const username = parseUsername(formData.get("username"));
  const passwordRaw = formData.get("password");
  const confirmRaw = formData.get("confirm");
  const passwordText = typeof passwordRaw === "string" ? passwordRaw : "";
  const confirmText = typeof confirmRaw === "string" ? confirmRaw : "";
  if (!username) {
    return { ok: false as const, error: "Use 3 to 32 letters or numbers. Start with a letter." };
  }
  if (process.env.APP_PASSWORD?.trim() && username === adminUsername()) {
    return { ok: false as const, error: "That username is the admin login." };
  }
  if (!passwordText && !passwordRequired) {
    return { ok: true as const, username, password: null };
  }
  const password = parsePassword(passwordRaw);
  if (!password) {
    return { ok: false as const, error: "Use at least 4 characters for the password." };
  }
  if (password !== confirmText) {
    return { ok: false as const, error: "Type the same password in both fields." };
  }
  return { ok: true as const, username, password };
}

export async function createPersonLogin(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!(await requireAdmin())) return { error: READ_ONLY };
  if (!process.env.APP_PASSWORD?.trim() && !(await hasDbAdmin())) {
    return { error: "Set your admin login before adding a person's login." };
  }
  const borrowerId = String(formData.get("borrowerId") || "");
  if (!isUuid(borrowerId) || !(await getBorrower(borrowerId))) {
    return { error: "That person was not found." };
  }
  if (await findViewerByBorrower(borrowerId)) {
    return { error: "This person already has a login." };
  }
  const fields = loginFields(formData, true);
  if (!fields.ok) return { error: fields.error };
  if (!fields.password) return { error: "Use at least 4 characters for the password." };

  try {
    await insertUser({
      username: fields.username,
      password: fields.password,
      role: "viewer",
      borrowerId,
    });
  } catch (error) {
    const kind = duplicateLoginKind(error);
    if (kind === "person") return { error: "This person already has a login." };
    if (kind === "username") return { error: "That username is already used." };
    throw error;
  }
  refresh(borrowerId);
  redirect(`/people/${borrowerId}?notice=user#login`);
}

export async function updatePersonLogin(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!(await requireAdmin())) return { error: READ_ONLY };
  const id = String(formData.get("id") || "");
  const borrowerId = String(formData.get("borrowerId") || "");
  if (!isUuid(id) || !isUuid(borrowerId)) return { error: "That login was not found." };
  const existing = await findUserById(id);
  if (!existing || existing.role !== "viewer" || existing.borrowerId !== borrowerId) {
    return { error: "That login was not found." };
  }
  const fields = loginFields(formData, false);
  if (!fields.ok) return { error: fields.error };

  try {
    await saveViewerLogin({ id, username: fields.username, password: fields.password });
  } catch (error) {
    if (duplicateLoginKind(error) === "username") {
      return { error: "That username is already used." };
    }
    throw error;
  }
  refresh(borrowerId);
  redirect(`/people/${borrowerId}?notice=login-updated#login`);
}

export async function deletePersonLogin(formData: FormData) {
  if (!(await requireAdmin())) redirect("/?error=readonly");
  const id = String(formData.get("id") || "");
  if (!isUuid(id)) redirect("/");
  const existing = await findUserById(id);
  if (!existing || existing.role !== "viewer") redirect("/");
  await removeViewer(id);
  refresh(existing.borrowerId ?? undefined);
  redirect(
    existing.borrowerId
      ? `/people/${existing.borrowerId}?notice=deleted#login`
      : "/?notice=deleted",
  );
}

export async function giveMoney(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!(await requireAdmin())) return { error: READ_ONLY };
  const principal = parseAmount(formData.get("principal"));
  const rate = parseRate(formData.get("monthlyRate"));
  const borrowerRate = parseOptionalRate(formData.get("borrowerRate"));
  const givenOn = parseDate(formData.get("givenOn"));
  const notes = parseNotes(formData.get("notes"));
  const placement = parsePlacement(formData);
  const borrowerField = String(formData.get("borrowerId") || "");

  if (!principal) return { error: "Enter the amount you gave." };
  if (rate == null) {
    return { error: "Enter a monthly interest rate from 0 to 100." };
  }
  if (borrowerRate == null) {
    return { error: "Their monthly interest rate must be from 0 to 100." };
  }
  if (!givenOn) return { error: "Enter a valid date." };
  if (notes.error) return { error: notes.error };
  if (placement.error) return { error: placement.error };

  let borrowerId = borrowerField;
  if (!borrowerId || borrowerId === "new") {
    const name = cleanName(formData.get("name"));
    const phone = parsePhone(formData.get("phone"));
    if (!name) return { error: "Enter the person's name." };
    if (name.length > 80) return { error: "Name is too long." };
    if (phone.error) return { error: phone.error };
    const existing = await findBorrowerByName(name);
    if (existing) {
      return {
        error: `${existing.name} is already on the ledger. Choose them from the list so their records stay together.`,
      };
    }
    borrowerId = await insertBorrower({ name, phone: phone.phone });
  } else {
    if (!isUuid(borrowerId)) return { error: "Choose a person from the list." };
    const borrower = await getBorrower(borrowerId);
    if (!borrower) return { error: "That person is not on the ledger anymore." };
  }

  await insertLoan({
    borrowerId,
    principal,
    monthlyRate: rate,
    borrowerRate,
    placement: placement.placement,
    placementName: placement.placementName,
    givenOn,
    notes: notes.notes,
  });
  refresh(borrowerId);
  redirect(`/people/${borrowerId}?notice=loan`);
}

export async function recordPayment(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!(await requireAdmin())) return { error: READ_ONLY };
  const loanId = String(formData.get("loanId") || "");
  const kind = String(formData.get("kind") || "");
  const amount = parseAmount(formData.get("amount"));
  const paidOn = parseDate(formData.get("paidOn"));
  const notes = parseNotes(formData.get("notes"));

  if (!isUuid(loanId)) return { error: "That record was not found." };
  if (kind !== "interest" && kind !== "principal" && kind !== "partial") {
    return { error: "Choose interest, overall, or partial." };
  }
  if (!amount) return { error: "Enter the amount they paid." };
  if (!paidOn) return { error: "Enter a valid date." };
  if (notes.error) return { error: notes.error };

  const loan = await getLoan(loanId);
  if (!loan) return { error: "That record was not found." };
  if (
    (kind === "principal" || kind === "partial") &&
    Math.round(amount * 100) > Math.round(loan.outstanding * 100)
  ) {
    return {
      error:
        loan.outstanding < 0.01
          ? "This record is already settled. There is no money left to return."
          : `${kind === "partial" ? "Partial" : "Overall"} cannot be more than ${formatINR(loan.outstanding)}, which they still have.`,
    };
  }

  await insertPayment({
    loanId,
    kind,
    amount,
    paidOn,
    notes: notes.notes,
  });
  refresh(loan.borrowerId);
  redirectBack(formData, `/people/${loan.borrowerId}?notice=payment`);
}

function parseMarks(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed) || parsed.length === 0 || parsed.length > 30) return null;
  const marks: { loanId: string; dueOn: string }[] = [];
  for (const item of parsed) {
    if (!item || typeof item !== "object") return null;
    const loanId = "loanId" in item ? String(item.loanId) : "";
    const dueOn = "dueOn" in item ? String(item.dueOn) : "";
    if (!isUuid(loanId) || !parseDate(dueOn)) return null;
    marks.push({ loanId, dueOn });
  }
  return marks;
}

export async function markInterestPaid(formData: FormData) {
  if (!(await requireAdmin())) redirect("/?error=readonly");
  const marks = parseMarks(formData.get("marks"));
  const returnTo = safeNextPath(formData.get("returnTo"));
  if (!marks) redirect(returnTo);

  const seen = new Set<string>();
  const ledgers = new Map<string, Awaited<ReturnType<typeof getPersonLedger>>>();
  for (const mark of marks) {
    const key = `${mark.loanId}:${mark.dueOn}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const loan = await getLoan(mark.loanId);
    if (!loan) continue;
    let ledger = ledgers.get(loan.borrowerId);
    if (ledger === undefined) {
      ledger = await getPersonLedger(loan.borrowerId);
      ledgers.set(loan.borrowerId, ledger);
    }
    if (!ledger) continue;
    const amount = interestRemainingOn(loan, ledger.payments, mark.dueOn);
    if (amount < 0.01) continue;
    await insertPayment({
      loanId: loan.id,
      kind: "interest",
      amount,
      paidOn: mark.dueOn,
      notes: null,
    });
    refresh(loan.borrowerId);
  }
  redirect(returnTo.includes("notice=") ? returnTo : `${returnTo}?notice=payment`);
}

function parseClears(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed) || parsed.length === 0 || parsed.length > 30) return null;
  const clears: { loanId: string; paymentIds: string[] }[] = [];
  for (const item of parsed) {
    if (!item || typeof item !== "object" || !("paymentIds" in item) || !Array.isArray(item.paymentIds)) {
      return null;
    }
    const loanId = "loanId" in item ? String(item.loanId) : "";
    if (!isUuid(loanId) || item.paymentIds.length === 0 || item.paymentIds.length > 12) return null;
    const paymentIds = item.paymentIds.map((id: unknown) => String(id));
    if (paymentIds.some((id: string) => !isUuid(id))) return null;
    clears.push({ loanId, paymentIds });
  }
  return clears;
}

function withNotice(path: string, notice: string) {
  const hashAt = path.indexOf("#");
  const hash = hashAt >= 0 ? path.slice(hashAt) : "";
  const base = hashAt >= 0 ? path.slice(0, hashAt) : path;
  const splitAt = base.indexOf("?");
  const pathname = splitAt >= 0 ? base.slice(0, splitAt) : base;
  const params = new URLSearchParams(splitAt >= 0 ? base.slice(splitAt + 1) : "");
  params.set("notice", notice);
  return `${pathname}?${params.toString()}${hash}`;
}

export async function markInterestUnpaid(formData: FormData) {
  if (!(await requireAdmin())) redirect("/?error=readonly");
  const clears = parseClears(formData.get("clears"));
  const returnTo = safeNextPath(formData.get("returnTo"));
  if (!clears) redirect(returnTo);

  const seen = new Set<string>();
  const ledgers = new Map<string, Awaited<ReturnType<typeof getPersonLedger>>>();
  for (const clear of clears) {
    const loan = await getLoan(clear.loanId);
    if (!loan) continue;
    let ledger = ledgers.get(loan.borrowerId);
    if (ledger === undefined) {
      ledger = await getPersonLedger(loan.borrowerId);
      ledgers.set(loan.borrowerId, ledger);
    }
    if (!ledger) continue;
    const allowed = new Set(
      ledger.payments
        .filter((payment) => payment.loanId === loan.id && payment.kind === "interest")
        .map((payment) => payment.id),
    );
    let removed = false;
    for (const paymentId of clear.paymentIds) {
      if (seen.has(paymentId) || !allowed.has(paymentId)) continue;
      seen.add(paymentId);
      await removePayment(paymentId);
      removed = true;
    }
    if (removed) refresh(loan.borrowerId);
  }
  redirect(withNotice(returnTo, "unpaid"));
}

export async function updateLoan(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!(await requireAdmin())) return { error: READ_ONLY };
  const id = String(formData.get("id") || "");
  const principal = parseAmount(formData.get("principal"));
  const rate = parseRate(formData.get("monthlyRate"));
  const borrowerRate = parseOptionalRate(formData.get("borrowerRate"));
  const givenOn = parseDate(formData.get("givenOn"));
  const notes = parseNotes(formData.get("notes"));
  const placement = parsePlacement(formData);

  if (!isUuid(id)) return { error: "That record was not found." };
  const loan = await getLoan(id);
  if (!loan) return { error: "That record was not found." };
  if (!principal) return { error: "Enter the amount you gave." };
  if (rate == null) {
    return { error: "Enter a monthly interest rate from 0 to 100." };
  }
  if (borrowerRate == null) {
    return { error: "Their monthly interest rate must be from 0 to 100." };
  }
  if (!givenOn) return { error: "Enter a valid date." };
  if (notes.error) return { error: notes.error };
  if (placement.error) return { error: placement.error };
  if (Math.round(principal * 100) < Math.round(loan.principalPaid * 100)) {
    return {
      error: `The amount cannot be less than ${formatINR(loan.principalPaid)}, which they already returned.`,
    };
  }

  await saveLoan({
    id,
    principal,
    monthlyRate: rate,
    borrowerRate,
    placement: placement.placement,
    placementName: placement.placementName,
    givenOn,
    notes: notes.notes,
  });
  refresh(loan.borrowerId);
  redirectBack(formData, `/people/${loan.borrowerId}?notice=loan-updated`);
}

export async function updateLoanNotes(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!(await requireAdmin())) return { error: READ_ONLY };
  const id = String(formData.get("id") || "");
  const notes = parseNotes(formData.get("notes"));

  if (!isUuid(id)) return { error: "That record was not found." };
  const loan = await getLoan(id);
  if (!loan) return { error: "That record was not found." };
  if (notes.error) return { error: notes.error };

  await saveLoanNotes({ id, notes: notes.notes });
  refresh(loan.borrowerId);
  redirectBack(formData, `/records/${loan.id}?notice=loan-updated`);
}

export async function updateLoanBorrowerNotes(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await getActor();
  const id = String(formData.get("id") || "");
  const notes = parseNotes(formData.get("notes"));

  if (!isUuid(id)) return { error: "That record was not found." };
  const loan = await getLoan(id);
  if (!loan) return { error: "That record was not found." };

  const allowed =
    actor.role === "admin" ||
    (actor.role === "viewer" && actor.borrowerId === loan.borrowerId);
  if (!allowed) return { error: READ_ONLY };
  if (notes.error) return { error: notes.error };

  await saveLoanBorrowerNotes({ id, notes: notes.notes });
  refresh(loan.borrowerId);
  redirectBack(formData, `/records/${loan.id}?notice=loan-updated`);
}

export async function deleteLoanNotes(formData: FormData) {
  if (!(await requireAdmin())) redirect("/?error=readonly");
  const id = String(formData.get("id") || "");
  if (!isUuid(id)) redirect("/");
  const loan = await getLoan(id);
  if (!loan) redirect("/");
  await saveLoanNotes({ id, notes: null });
  refresh(loan.borrowerId);
  redirectBack(formData, `/records/${loan.id}?notice=deleted`);
}

export async function deleteLoanBorrowerNotes(formData: FormData) {
  const actor = await getActor();
  const id = String(formData.get("id") || "");
  if (!isUuid(id)) redirect("/");
  const loan = await getLoan(id);
  if (!loan) redirect("/");

  const allowed =
    actor.role === "admin" ||
    (actor.role === "viewer" && actor.borrowerId === loan.borrowerId);
  if (!allowed) redirect("/?error=readonly");

  await saveLoanBorrowerNotes({ id, notes: null });
  refresh(loan.borrowerId);
  redirectBack(formData, `/records/${loan.id}?notice=deleted`);
}

export async function updateLoanPlacement(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await getActor();
  const id = String(formData.get("id") || "");
  if (!isUuid(id)) return { error: "That record was not found." };
  const loan = await getLoan(id);
  if (!loan) return { error: "That record was not found." };

  const allowed =
    actor.role === "admin" ||
    (actor.role === "viewer" && actor.borrowerId === loan.borrowerId);
  if (!allowed) return { error: READ_ONLY };

  const placement = parsePlacement(formData);
  if (placement.error) return { error: placement.error };

  const borrowerRate = parseOptionalRate(formData.get("borrowerRate"));
  if (borrowerRate == null) {
    return { error: "Interest rate must be from 0 to 100." };
  }

  await saveLoanPlacement({
    id,
    placement: placement.placement,
    placementName: placement.placementName,
    borrowerRate,
  });
  refresh(loan.borrowerId);
  redirectBack(formData, `/records/${loan.id}?notice=loan-updated`);
}

export async function updatePerson(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!(await requireAdmin())) return { error: READ_ONLY };
  const id = String(formData.get("id") || "");
  const name = cleanName(formData.get("name"));
  const phone = parsePhone(formData.get("phone"));
  const notes = parseNotes(formData.get("notes"));

  if (!isUuid(id)) return { error: "That person was not found." };
  if (!name) return { error: "Enter a name." };
  if (name.length > 80) return { error: "Name is too long." };
  if (phone.error) return { error: phone.error };
  if (notes.error) return { error: notes.error };

  const borrower = await getBorrower(id);
  if (!borrower) return { error: "That person was not found." };
  const existing = await findBorrowerByName(name);
  if (existing && existing.id !== id) {
    return { error: `${existing.name} is already on the ledger.` };
  }

  await saveBorrower({ id, name, phone: phone.phone, notes: notes.notes });
  refresh(id);
  redirect(`/people/${id}?notice=person`);
}

export async function deletePayment(formData: FormData) {
  if (!(await requireAdmin())) redirect("/?error=readonly");
  const id = String(formData.get("id") || "");
  const payment = await getPaymentContext(id);
  if (!payment) redirect("/");
  await removePayment(id);
  refresh(payment.borrowerId);
  redirectBack(formData, `/people/${payment.borrowerId}?notice=deleted`);
}

export async function deleteLoan(formData: FormData) {
  if (!(await requireAdmin())) redirect("/?error=readonly");
  const id = String(formData.get("id") || "");
  const loan = await getLoan(id);
  if (!loan) redirect("/");
  await removeLoan(id);
  refresh(loan.borrowerId);
  redirect(`/people/${loan.borrowerId}?notice=deleted`);
}

export async function deletePerson(formData: FormData) {
  if (!(await requireAdmin())) redirect("/?error=readonly");
  const id = String(formData.get("id") || "");
  if (!isUuid(id)) redirect("/");
  await removeBorrower(id);
  refresh();
  redirect("/?notice=deleted");
}
