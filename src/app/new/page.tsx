import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { GiveMoneyForm } from "@/components/give-money-form";
import { DbError, NeonSetup } from "@/components/neon-setup";
import { databaseMode } from "@/lib/db";
import { firstQuery, safeErrorMessage, todayISO } from "@/lib/format";
import { getBorrower, listPeopleOptions } from "@/lib/ledger";
import { isUuid } from "@/lib/parse";
import { getActor } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function NewEntryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await getActor();
  if (actor.role !== "admin") redirect("/");
  if (databaseMode() === "unconfigured") return <NeonSetup />;

  const personId = firstQuery((await searchParams).person);
  try {
    const [people, locked] = await Promise.all([
      listPeopleOptions(),
      personId && isUuid(personId) ? getBorrower(personId) : Promise.resolve(null),
    ]);
    const sorted = [...people].sort((a, b) => a.name.localeCompare(b.name));
    const back = locked ? `/people/${locked.id}` : "/";
    return (
      <div className="space-y-4">
        <Link
          href={back}
          className="inline-flex min-h-10 items-center gap-1.5 text-[11px] font-semibold sm:text-xs text-green"
        >
          <ArrowLeft size={16} strokeWidth={2.2} aria-hidden />
          {locked ? locked.name : "Home"}
        </Link>
        <GiveMoneyForm
          people={sorted}
          today={todayISO()}
          locked={locked ? { id: locked.id, name: locked.name } : undefined}
        />
      </div>
    );
  } catch (error) {
    return <DbError message={safeErrorMessage(error)} />;
  }
}
