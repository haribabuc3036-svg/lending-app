"use client";

import { useState } from "react";
import { useActionState } from "react";
import { giveMoney, type ActionState } from "@/app/actions";
import { errorText, inputClass, labelClass, primaryButton } from "@/components/ui";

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
  const [state, action, pending] = useActionState(giveMoney, initialState);
  const [choice, setChoice] = useState(people.length === 0 ? "new" : "");
  const [principal, setPrincipal] = useState("");
  const [rate, setRate] = useState("");
  const [givenOn, setGivenOn] = useState(today);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");

  const showNewPerson = !locked && (people.length === 0 || choice === "new");

  return (
    <section id="give" className="scroll-mt-24 rounded-3xl border border-line bg-card p-4 shadow-sm sm:p-5">
      <h2 className="break-words font-serif text-lg tracking-tight">
        {locked ? locked.name : "Add new entry"}
      </h2>
      <form action={action} className="mt-5 space-y-4" autoComplete="off">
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
        {state.error && (
          <p className={errorText} role="alert">
            {state.error}
          </p>
        )}
        <button className={primaryButton} disabled={pending}>
          {pending ? "Saving…" : "Save this amount"}
        </button>
      </form>
    </section>
  );
}
