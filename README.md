# Finance Management

A private ledger for money you lend: who has it, the interest you receive each month, and the payments they make.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Without `DATABASE_URL`, the app stores data in `.data/` on this computer. To use Neon locally, copy `.env.example` to `.env.local`, set `DATABASE_URL`, and restart.

## Neon and Vercel

1. Create a Neon project and copy the pooled connection string.
2. Import this repository into Vercel.
3. Add `DATABASE_URL` in the Vercel project environment variables.
4. Add `APP_PASSWORD` so the ledger is not public. Sign in as `admin` with that password, or set `ADMIN_USERNAME` first.
5. Open a person and create their login. That login sees only that person's records, and only the admin can add, change, or remove it.
6. Deploy.

Tables are created on the first request. You do not need to run SQL by hand.

## How the numbers work

Each time you give money, that is its own record, with a monthly interest rate. A person can have several records.

Interest each month is the rate applied to the money still with them. An interest payment is recorded on its own. An overall payment means they returned principal, and the monthly interest falls with what is left.
