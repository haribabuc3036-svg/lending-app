"use client";

import { useRouter } from "next/navigation";

type PersonOption = { id: string; name: string };

export function InterestPersonFilter({
  people,
  selectedId,
}: {
  people: PersonOption[];
  selectedId: string | null;
}) {
  const router = useRouter();

  return (
    <label className="block space-y-1.5">
      <span className="text-[11px] font-medium text-muted sm:text-xs">Person</span>
      <select
        value={selectedId ?? ""}
        onChange={(event) => {
          const value = event.target.value;
          router.push(value ? `/interest?person=${value}` : "/interest");
        }}
        className="w-full min-h-9 rounded-xl border border-line bg-white px-3 py-2 text-[13px] text-ink outline-none transition focus:border-green sm:min-h-10 sm:text-sm"
        aria-label="Filter interest by person"
      >
        <option value="">All people</option>
        {people.map((person) => (
          <option key={person.id} value={person.id}>
            {person.name}
          </option>
        ))}
      </select>
    </label>
  );
}
