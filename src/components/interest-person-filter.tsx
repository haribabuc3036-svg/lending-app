"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronsUpDown, Search, Users } from "lucide-react";

type PersonOption = { id: string; name: string };

export function InterestPersonFilter({
  people,
  selectedId,
}: {
  people: PersonOption[];
  selectedId: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const selected = people.find((person) => person.id === selectedId) ?? null;

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return people;
    return people.filter((person) => person.name.toLowerCase().includes(needle));
  }, [people, query]);

  function go(personId: string | null) {
    setOpen(false);
    setQuery("");
    router.push(personId ? `/interest?person=${personId}` : "/interest");
  }

  return (
    <div className="space-y-1.5 sm:space-y-2">
      <div
        role="group"
        aria-label="Interest scope"
        className="relative grid min-h-9 grid-cols-2 rounded-full border border-line bg-paper p-0.5 sm:min-h-11 sm:p-1"
      >
        <span
          aria-hidden
          className={`pointer-events-none absolute inset-y-0.5 left-0.5 w-[calc(50%-0.25rem)] rounded-full bg-green shadow-[0_8px_16px_-12px_rgba(14,107,79,0.9)] transition-transform duration-300 ease-out sm:inset-y-1 sm:left-1 ${
            selectedId ? "translate-x-full" : "translate-x-0"
          }`}
        />
        <button
          type="button"
          aria-pressed={!selectedId}
          onClick={() => go(null)}
          className={`relative z-[1] inline-flex min-h-8 touch-manipulation items-center justify-center gap-1 rounded-full px-2 text-[11px] font-semibold transition-colors duration-300 sm:min-h-9 sm:gap-1.5 sm:px-3 sm:text-sm ${
            !selectedId ? "text-white" : "text-muted"
          }`}
        >
          <Users size={13} strokeWidth={2.2} aria-hidden />
          All
        </button>
        <button
          type="button"
          aria-pressed={Boolean(selectedId)}
          onClick={() => {
            setOpen(true);
            window.requestAnimationFrame(() => inputRef.current?.focus());
          }}
          className={`relative z-[1] inline-flex min-h-8 touch-manipulation items-center justify-center gap-1 rounded-full px-2 text-[11px] font-semibold transition-colors duration-300 sm:min-h-9 sm:gap-1.5 sm:px-3 sm:text-sm ${
            selectedId ? "text-white" : "text-muted"
          }`}
        >
          Person
          <ChevronsUpDown size={13} strokeWidth={2.2} aria-hidden />
        </button>
      </div>

      {(open || selectedId) && (
        <div className="overflow-hidden rounded-xl border border-line bg-card shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)] sm:rounded-2xl">
          {open && (
            <div className="border-b border-line px-2.5 py-1.5 sm:px-3 sm:py-2">
              <label className="flex min-h-9 items-center gap-2 rounded-xl border border-line bg-white px-2.5 sm:min-h-11 sm:px-3">
                <Search size={14} className="shrink-0 text-muted" aria-hidden />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search person"
                  className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none"
                  autoComplete="off"
                  autoCapitalize="words"
                />
              </label>
            </div>
          )}
          {open ? (
            <ul className="max-h-56 overflow-y-auto divide-y divide-line/70 sm:max-h-64">
              {filtered.length === 0 ? (
                <li className="px-2.5 py-2 text-[11px] text-muted sm:px-4 sm:py-3.5 sm:text-sm">
                  No match.
                </li>
              ) : (
                filtered.map((person) => {
                  const active = person.id === selectedId;
                  return (
                    <li key={person.id}>
                      <button
                        type="button"
                        onClick={() => go(person.id)}
                        className="flex min-h-8 w-full items-center gap-2 px-2.5 py-1.5 text-left text-[11px] active:bg-paper/70 sm:min-h-12 sm:gap-3 sm:px-4 sm:py-3 sm:text-sm"
                      >
                        <span className="min-w-0 flex-1 truncate font-medium">
                          {person.name}
                        </span>
                        {active && (
                          <Check size={14} className="shrink-0 text-green" aria-hidden />
                        )}
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          ) : selected ? (
            <div className="flex min-h-8 items-center justify-between gap-2 px-2.5 py-1.5 text-[11px] sm:min-h-12 sm:gap-3 sm:px-4 sm:py-3 sm:text-sm">
              <span className="min-w-0 truncate font-medium">{selected.name}</span>
              <button
                type="button"
                onClick={() => {
                  setOpen(true);
                  window.requestAnimationFrame(() => inputRef.current?.focus());
                }}
                className="shrink-0 font-semibold text-green"
              >
                Change
              </button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
