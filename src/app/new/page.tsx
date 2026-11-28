import { connection } from "next/server";
import { redirect } from "next/navigation";
import { GiveMoneyForm } from "@/components/give-money-form";
import { DbError, NeonSetup } from "@/components/neon-setup";
import { databaseMode } from "@/lib/db";
import { firstQuery, safeErrorMessage } from "@/lib/format";
import { getBorrower, getDashboard } from "@/lib/ledger";
import { isUuid } from "@/lib/parse";
import { getActor } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function NewEntryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const actor = await getActor();
  if (actor.role !== "admin") redirect("/");
  if (databaseMode() === "unconfigured") return <NeonSetup />;

  const personId = firstQuery((await searchParams).person);
  try {
    const data = await getDashboard();
    const people = [...data.people].sort((a, b) => a.name.localeCompare(b.name));
    const locked =
      personId && isUuid(personId) ? await getBorrower(personId) : null;
    return (
      <GiveMoneyForm
        people={people}
        today={data.today}
        locked={locked ? { id: locked.id, name: locked.name } : undefined}
      />
    );
  } catch (error) {
    return <DbError message={safeErrorMessage(error)} />;
  }
}
