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
    <div className="space-y-2">
      <div
        role="group"
        aria-label="Interest scope"
        className="relative grid min-h-11 grid-cols-2 rounded-full border border-line bg-paper p-1"
      >
        <span
          aria-hidden
          className={`pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-green shadow-[0_8px_16px_-12px_rgba(14,107,79,0.9)] transition-transform duration-300 ease-out ${
            selectedId ? "translate-x-full" : "translate-x-0"
          }`}
        />
        <button
          type="button"
          aria-pressed={!selectedId}
          onClick={() => go(null)}
          className={`relative z-[1] inline-flex min-h-9 touch-manipulation items-center justify-center gap-1.5 rounded-full px-3 text-sm font-semibold transition-colors duration-300 ${
            !selectedId ? "text-white" : "text-muted"
          }`}
        >
          <Users size={14} strokeWidth={2.2} aria-hidden />
          All
        </button>
        <button
          type="button"
          aria-pressed={Boolean(selectedId)}
          onClick={() => {
            setOpen(true);
            window.requestAnimationFrame(() => inputRef.current?.focus());
          }}
          className={`relative z-[1] inline-flex min-h-9 touch-manipulation items-center justify-center gap-1.5 rounded-full px-3 text-sm font-semibold transition-colors duration-300 ${
            selectedId ? "text-white" : "text-muted"
          }`}
        >
          Person
          <ChevronsUpDown size={14} strokeWidth={2.2} aria-hidden />
        </button>
      </div>

      {(open || selectedId) && (
        <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)]">
          {open && (
            <div className="border-b border-line px-3 py-2">
              <label className="flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-3">
                <Search size={16} className="shrink-0 text-muted" aria-hidden />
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
            <ul className="max-h-64 overflow-y-auto divide-y divide-line">
              {filtered.length === 0 ? (
                <li className="px-4 py-3.5 text-sm text-muted">No match.</li>
              ) : (
                filtered.map((person) => {
                  const active = person.id === selectedId;
                  return (
                    <li key={person.id}>
                      <button
                        type="button"
                        onClick={() => go(person.id)}
                        className="flex min-h-12 w-full items-center gap-3 px-4 py-3 text-left text-sm active:bg-paper/70"
                      >
                        <span className="min-w-0 flex-1 truncate font-medium">
                          {person.name}
                        </span>
                        {active && (
                          <Check size={16} className="shrink-0 text-green" aria-hidden />
                        )}
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          ) : selected ? (
            <div className="flex min-h-12 items-center justify-between gap-3 px-4 py-3 text-sm">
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
