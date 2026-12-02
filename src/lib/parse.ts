export function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

export function cleanName(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return "";
  return value.trim().replace(/\s+/g, " ");
}

export function parseAmount(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/[₹,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const amount = Number(cleaned);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000_000) {
    return null;
  }
  return Math.round(amount * 100) / 100;
}

export function parseRate(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return null;
  const cleaned = value.trim();
  if (!/^\d+(\.\d{1,3})?$/.test(cleaned)) return null;
  const rate = Number(cleaned);
  if (!Number.isFinite(rate) || rate < 0 || rate > 100) return null;
  return Math.round(rate * 1000) / 1000;
}

/** Empty means 0 (optional rate fields). */
export function parseOptionalRate(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return 0;
  if (!value.trim()) return 0;
  return parseRate(value);
}

export function parsePlacement(formData: FormData): {
  placement: "self" | "other" | null;
  placementName: string | null;
  error?: string;
} {
  const raw = String(formData.get("placement") || "").trim();
  if (!raw) return { placement: null, placementName: null };
  if (raw === "self") return { placement: "self", placementName: null };
  if (raw === "other") {
    const name = cleanName(formData.get("placementName"));
    if (!name) {
      return {
        placement: "other",
        placementName: null,
        error: "Enter who they gave it to.",
      };
    }
    if (name.length > 80) {
      return {
        placement: "other",
        placementName: null,
        error: "That name is too long.",
      };
    }
    return { placement: "other", placementName: name };
  }
  return { placement: null, placementName: null, error: "Choose self or someone else." };
}

export function parseDate(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day ||
    year < 2000 ||
    year > 2100
  ) {
    return null;
  }
  return value;
}

export function parseNotes(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return { notes: null as string | null };
  const notes = value.trim();
  if (!notes) return { notes: null };
  if (notes.length > 280) {
    return {
      notes: null,
      error: "Keep the note under 280 characters.",
    };
  }
  return { notes };
}

export function parsePhone(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return { phone: null as string | null };
  const phone = value.trim();
  if (!phone) return { phone: null };
  if (phone.length > 20) {
    return { phone: null, error: "Phone number is too long." };
  }
  return { phone };
}

export function parseUsername(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return null;
  const username = value.trim().toLowerCase();
  if (!/^[a-z][a-z0-9._-]{2,31}$/.test(username)) return null;
  return username;
}

export function parsePassword(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return null;
  if (value.length < 4 || value.length > 72) return null;
  return value;
}

export function safeNextPath(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return "/";
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/login")) {
    return "/";
  }
  return value;
}
