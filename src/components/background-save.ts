"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ActionState } from "@/app/actions";

export function isNextRedirect(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    String((error as { digest?: unknown }).digest).startsWith("NEXT_REDIRECT")
  );
}

export function useBackgroundSave() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<ActionState | void>) {
    setError(null);
    try {
      const result = await action();
      if (result?.error) {
        setError(result.error);
        return false;
      }
      router.refresh();
      return true;
    } catch (caught) {
      if (isNextRedirect(caught)) throw caught;
      setError("Could not save. Try again.");
      return false;
    }
  }

  return { error, setError, run };
}
