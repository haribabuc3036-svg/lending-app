"use client";

import { useState } from "react";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import {
  createPersonLogin,
  deletePersonLogin,
  updatePersonLogin,
} from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { CredentialForm } from "@/components/credential-form";
import { IconWell } from "@/components/icons";

export function PersonLoginPanel({
  borrowerId,
  borrowerName,
  canCreateLogin,
  login,
  startOpen = false,
}: {
  borrowerId: string;
  borrowerName: string;
  canCreateLogin: boolean;
  login: { id: string; username: string } | null;
  startOpen?: boolean;
}) {
  const [open, setOpen] = useState(startOpen);
  const [removed, setRemoved] = useState(false);
  const hasLogin = Boolean(login) && !removed;

  if (removed) {
    return <p className="text-[11px] text-muted sm:text-xs">Removing login…</p>;
  }

  if (!open) {
    if (!canCreateLogin) {
      return (
        <p className="text-[11px] text-muted sm:text-xs">
          <Link href="/logins" className="font-semibold text-green">
            Set your admin login
          </Link>{" "}
          before giving {borrowerName} a username and password.
        </p>
      );
    }

    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-9 w-full items-center justify-center gap-2 rounded-full border border-line bg-card px-4 text-[11px] font-semibold sm:text-xs text-green shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)]"
      >
        <IconWell icon={KeyRound} tone="soft" size="sm" />
        {hasLogin ? "Edit login" : "Add login"}
      </button>
    );
  }

  return (
    <section
      id="login"
      className="scroll-mt-24 rounded-2xl border border-line bg-card p-4 shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)]"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-serif text-sm tracking-tight sm:text-base">
          <KeyRound size={16} className="text-green" aria-hidden />
          Login
        </h2>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="inline-flex min-h-9 items-center rounded-full px-3 text-[11px] font-semibold sm:text-xs text-muted hover:bg-line/40"
        >
          Close
        </button>
      </div>

      {!canCreateLogin ? (
        <p className="mt-2 text-xs">
          <Link href="/logins" className="font-semibold text-green">
            Set your admin login
          </Link>{" "}
          before giving {borrowerName} a username and password.
        </p>
      ) : hasLogin && login ? (
        <>
          <CredentialForm
            key={login.username}
            action={updatePersonLogin}
            submitLabel="Save login"
            hidden={{ id: login.id, borrowerId }}
            defaultUsername={login.username}
            passwordRequired={false}
          />
          <ConfirmButton
            action={deletePersonLogin}
            fields={{ id: login.id }}
            message={`Remove the login for ${borrowerName}?`}
            onOptimistic={() => setRemoved(true)}
            onRevert={() => setRemoved(false)}
            className="mt-3 inline-flex min-h-9 items-center text-xs font-medium text-muted hover:text-danger"
          >
            Remove this login
          </ConfirmButton>
        </>
      ) : (
        <CredentialForm
          action={createPersonLogin}
          submitLabel="Create login"
          hidden={{ borrowerId }}
        />
      )}
    </section>
  );
}
