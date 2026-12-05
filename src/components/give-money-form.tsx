"use client";

import { useState } from "react";
import { PlusCircle } from "lucide-react";
import { giveMoney, type ActionState } from "@/app/actions";
import { isNextRedirect, useBackgroundSave } from "@/components/background-save";
import { IconWell } from "@/components/icons";
import { errorText, inputClass, labelClass, primaryButton } from "@/components/ui";
import { formatINR } from "@/lib/format";

type PersonOption = { id: string; name: string; phone: string | null };

const initialState: ActionState = { error: null };

export function GiveMoneyForm({
  people,
  today,
  locked,
}: {
  people: PersonOption[];
  today: string;
  locked?: { id: string; name: string };
}) {
  const { error, run } = useBackgroundSave();
  const [receipt, setReceipt] = useState<string | null>(null);
  const [choice, setChoice] = useState(people.length === 0 ? "new" : "");
  const [principal, setPrincipal] = useState("");
  const [rate, setRate] = useState("");
  const [borrowerRate, setBorrowerRate] = useState("");
  const [placement, setPlacement] = useState("");
  const [placementName, setPlacementName] = useState("");
  const [givenOn, setGivenOn] = useState(today);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");

  const showNewPerson = !locked && (people.length === 0 || choice === "new");

  return (
    <section
      id="give"
      className="scroll-mt-24 overflow-hidden rounded-2xl border border-line bg-card shadow-[0_10px_24px_-18px_rgba(30,26,20,0.35)]"
    >
      <div className="flex items-center gap-2.5 border-b border-line px-4 py-3.5">
        <IconWell icon={PlusCircle} tone="soft" size="sm" />
        <h2 className="break-words font-serif text-sm tracking-tight sm:text-base">
          {locked ? locked.name : "Add new entry"}
        </h2>
      </div>
      {receipt ? (
        <p className="px-4 py-4 text-[11px] text-muted sm:px-5 sm:text-xs">{receipt}</p>
      ) : null}
      <form
        className={`space-y-4 px-4 py-4 sm:px-5 ${receipt ? "hidden" : ""}`}
        autoComplete="off"
        onSubmit={async (event) => {
          event.preventDefault();
          const form = event.currentTarget;
          if (!form.reportValidity()) return;
          const selected = people.find((person) => person.id === choice);
          const who = locked?.name || selected?.name || name.trim() || "them";
          setReceipt(`Saving ${formatINR(Number(principal))} for ${who}…`);
          try {
            const ok = await run(() => giveMoney(initialState, new FormData(form)));
            if (!ok) setReceipt(null);
          } catch (caught) {
            if (isNextRedirect(caught)) throw caught;
            setReceipt(null);
          }
        }}
      >
        {locked ? (
          <input type="hidden" name="borrowerId" value={locked.id} />
        ) : people.length === 0 ? (
          <input type="hidden" name="borrowerId" value="new" />
        ) : (
          <label className={labelClass}>
            Person
            <select
              name="borrowerId"
              required
              value={choice}
              onChange={(event) => setChoice(event.target.value)}
              className={inputClass}
            >
              <option value="" disabled>
                Choose a person
              </option>
              {people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.phone ? `${person.name} · ${person.phone}` : person.name}
                </option>
              ))}
              <option value="new">Someone new</option>
            </select>
          </label>
        )}

        {showNewPerson && (
          <>
            <label className={labelClass}>
              Name
              <input
                name="name"
                required
                maxLength={80}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className={inputClass}
                autoComplete="name"
              />
            </label>
            <label className={labelClass}>
              Phone
              <span className="font-normal text-muted"> optional</span>
              <input
                name="phone"
                maxLength={20}
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className={inputClass}
                autoComplete="tel"
              />
            </label>
          </>
        )}

        <label className={labelClass}>
          Amount you gave (₹)
          <input
            name="principal"
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            required
            value={principal}
            onChange={(event) => setPrincipal(event.target.value)}
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Interest each month (%)
          <input
            name="monthlyRate"
            type="number"
            inputMode="decimal"
            min="0"
            max="100"
            step="0.001"
            required
            value={rate}
            onChange={(event) => setRate(event.target.value)}
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Their interest each month (%)
          <span className="font-normal text-muted"> optional</span>
          <input
            name="borrowerRate"
            type="number"
            inputMode="decimal"
            min="0"
            max="100"
            step="0.001"
            value={borrowerRate}
            onChange={(event) => setBorrowerRate(event.target.value)}
            className={inputClass}
          />
        </label>
        <fieldset>
          <legend className={labelClass}>They used it for</legend>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            {(
              [
                ["self", "Self"],
                ["other", "Someone else"],
              ] as const
            ).map(([value, label]) => (
              <label
                key={value}
                className={`flex min-h-9 cursor-pointer touch-manipulation items-center justify-center rounded-full border px-3 text-[11px] font-semibold sm:text-xs ${
                  placement === value
                    ? "border-green bg-green text-white"
                    : "border-line bg-white text-ink"
                }`}
              >
                <input
                  className="sr-only"
                  type="radio"
                  name="placement"
                  value={value}
                  checked={placement === value}
                  onChange={() => setPlacement(value)}
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        {placement === "other" && (
          <label className={labelClass}>
            Name
            <input
              name="placementName"
              required
              maxLength={80}
              value={placementName}
              onChange={(event) => setPlacementName(event.target.value)}
              className={inputClass}
            />
          </label>
        )}
        <label className={labelClass}>
          Date
          <input
            name="givenOn"
            type="date"
            required
            min="2000-01-01"
            max="2100-12-31"
            value={givenOn}
            onChange={(event) => setGivenOn(event.target.value)}
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Note
          <span className="font-normal text-muted"> optional</span>
          <textarea
            name="notes"
            rows={2}
            maxLength={280}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            className={inputClass}
          />
        </label>
        {error && (
          <p className={errorText} role="alert">
            {error}
          </p>
        )}
        <button className={primaryButton}>Save this amount</button>
      </form>
    </section>
  );
}
