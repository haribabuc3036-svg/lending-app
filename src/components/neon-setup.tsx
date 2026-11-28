export function NeonSetup() {
  return (
    <section className="mx-auto max-w-xl rounded-3xl border border-line bg-card p-6 sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-copper">
        Neon
      </p>
      <h1 className="mt-2 break-words font-serif text-3xl tracking-tight sm:text-4xl">
        Connect the database
      </h1>
      <p className="mt-3 text-sm leading-6 text-muted">
        This deployment needs a Neon connection string before the ledger can
        save anything. Tables are created automatically on the first visit.
      </p>
      <ol className="mt-5 list-decimal space-y-2 pl-5 text-sm leading-6">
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
    <section className="mx-auto max-w-xl rounded-3xl border border-line bg-card p-6 sm:p-8">
      <h1 className="break-words font-serif text-3xl tracking-tight sm:text-4xl">
        The database did not open
      </h1>
      <p className="mt-3 text-sm text-danger" role="alert">
        {message}
      </p>
      <p className="mt-4 text-sm leading-6 text-muted">
        Check DATABASE_URL. Use the Neon pooled connection string, then restart
        locally or redeploy on Vercel.
      </p>
    </section>
  );
}
