const messages: Record<string, string> = {
  loan: "Saved. This amount is now on the ledger.",
  payment: "Payment recorded.",
  unpaid: "That month is open again.",
  "loan-updated": "Record updated.",
  person: "Details saved.",
  deleted: "Removed.",
  user: "Login saved. They can sign in and see only their own records.",
  "login-updated": "Login updated.",
  admin: "Your admin login is ready. Open a person to give them a login.",
};

const errors: Record<string, string> = {
  readonly: "This login can view the ledger. Only the admin can change it.",
};

export function Notice({
  notice,
  error,
}: {
  notice?: string;
  error?: string;
}) {
  const errorMessage = error ? errors[error] : undefined;
  if (errorMessage) {
    return (
      <p
        className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-danger"
        role="alert"
      >
        {errorMessage}
      </p>
    );
  }

  const message = notice ? messages[notice] : undefined;
  if (!message) return null;

  return (
    <p
      className="mb-4 rounded-xl border border-green/20 bg-card px-4 py-3 text-sm text-green"
      role="status"
    >
      {message}
    </p>
  );
}
