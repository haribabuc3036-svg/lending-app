import { AlertTriangle, Database } from "lucide-react";
import { IconWell } from "@/components/icons";

export function NeonSetup() {
  return (
    <section className="mx-auto max-w-xl overflow-hidden rounded-2xl border border-line bg-card p-5 shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)] sm:p-7">
      <div className="flex items-center gap-3">
        <IconWell icon={Database} tone="soft" size="lg" />
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-copper">
            Neon
          </p>
          <h1 className="font-serif text-xl tracking-tight sm:text-2xl">
            Connect the database
          </h1>
        </div>
      </div>
      <p className="mt-4 text-[11px] leading-5 sm:text-xs sm:leading-5 text-muted">
        This deployment needs a Neon connection string before the ledger can
        save anything. Tables are created automatically on the first visit.
      </p>
      <ol className="mt-5 list-decimal space-y-2.5 pl-5 text-[11px] leading-5 sm:text-xs sm:leading-5">
        <li>Create a project in Neon and copy the pooled connection string.</li>
        <li>
          In Vercel, open this project, then Settings, then Environment
          Variables.
        </li>
        <li>
          Add <code className="break-all font-mono text-ink">DATABASE_URL</code> with that
          string.
        </li>
        <li>
          Add <code className="font-mono text-ink">APP_PASSWORD</code> so the
          ledger is not public.
        </li>
        <li>Redeploy.</li>
      </ol>
    </section>
  );
}

export function DbError({ message }: { message: string }) {
  return (
    <section className="mx-auto max-w-xl overflow-hidden rounded-2xl border border-line bg-card p-5 shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)] sm:p-7">
      <div className="flex items-center gap-3">
        <IconWell icon={AlertTriangle} tone="copper" size="lg" />
        <h1 className="font-serif text-xl tracking-tight sm:text-2xl">
          The database did not open
        </h1>
      </div>
      <p className="mt-4 text-[11px] text-danger sm:text-xs" role="alert">
        {message}
      </p>
      <p className="mt-3 text-[11px] leading-5 sm:text-xs sm:leading-5 text-muted">
        Check DATABASE_URL. Use the Neon pooled connection string, then restart
        locally or redeploy on Vercel.
      </p>
    </section>
  );
}
