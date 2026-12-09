"use client";

import { useEffect, useId, useState } from "react";
import { ArrowSubmit } from "@/components/ui/ArrowButton";
import { clinic } from "@/content/clinic";

/** The same visit reasons the clinic scheduler accepts. The id is what gets saved. */
const REASONS = [
  { id: "Consultation", title: "Consultation", detail: "Talk through a concern" },
  { id: "New Patient Exam", title: "New patient exam", detail: "First visit at the clinic" },
  { id: "Prophylaxis", title: "Cleaning", detail: "Oral prophylaxis" },
  { id: "Follow-up", title: "Follow-up", detail: "After a recent visit" },
  { id: "Recall", title: "Recall", detail: "Routine check" },
] as const;

type BookingDay = { date: string; closed: boolean; slots: string[] };

type Confirmation = {
  reference: string;
  date: string;
  startTime: string;
  endTime: string;
  type: string;
  providerName: string;
  patientName: string;
};

function formatTime(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return value;
  const suffix = hours >= 12 ? "pm" : "am";
  const hour = hours % 12 || 12;
  return `${hour}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

function formatDay(iso: string, options: Intl.DateTimeFormatOptions) {
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(date);
}

export function ClinicScheduler() {
  const baseId = useId();
  const [days, setDays] = useState<BookingDay[] | null>(null);
  const [bookable, setBookable] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reason, setReason] = useState<(typeof REASONS)[number]["id"]>(REASONS[0].id);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [company, setCompany] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/book", { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        const body = (await response.json()) as { days?: BookingDay[]; bookable?: boolean; error?: string };
        if (!response.ok) throw new Error(body.error ?? "Could not read open times.");
        if (controller.signal.aborted) return;
        setBookable(body.bookable !== false);
        const nextDays = body.days ?? [];
        setDays(nextDays);
        const firstOpen = nextDays.find((day) => !day.closed && day.slots.length > 0);
        if (firstOpen) setDate(firstOpen.date);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(error instanceof Error ? error.message : "Could not read open times.");
        setDays([]);
      });
    return () => controller.abort();
  }, []);

  const selected = days?.find((day) => day.date === date);

  async function refreshDays(from: string) {
    const response = await fetch(`/api/book?from=${from}`, { cache: "no-store" });
    const next = (await response.json().catch(() => ({}))) as { days?: BookingDay[] };
    if (next.days) {
      setDays(next.days);
      setTime("");
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const response = await fetch("/api/book", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          type: reason,
          date,
          startTime: time,
          firstName,
          lastName,
          phone,
          email,
          note,
          company,
        }),
      });
      const body = (await response.json().catch(() => ({}))) as { booking?: Confirmation; error?: string };
      if (!response.ok || !body.booking) {
        setFormError(body.error ?? "Could not save the booking.");
        if (response.status === 400 || response.status === 409) await refreshDays(date);
        return;
      }
      setConfirmation(body.booking);
    } catch {
      setFormError("Could not reach the clinic. Check your connection, or call us.");
    } finally {
      setSaving(false);
    }
  }

  if (confirmation) {
    return (
      <div className="mt-8 max-w-xl">
        <p className="eyebrow text-red">You are booked</p>
        <h3 className="mt-3 font-display text-3xl tracking-[-0.03em]">{confirmation.patientName}</h3>
        <p className="mt-4 text-lg">
          {formatDay(confirmation.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          <span className="mt-1 block text-ink-soft">
            {formatTime(confirmation.startTime)} – {formatTime(confirmation.endTime)} · {confirmation.type}
          </span>
        </p>
        <p className="mt-3 text-sm text-ink-soft">With {confirmation.providerName}</p>
        <p className="mt-3 text-sm">
          Reference <span className="font-medium">{confirmation.reference}</span>
        </p>
        <p className="mt-4 max-w-xl text-sm text-ink-soft">
          This visit is on the clinic schedule. Please arrive a few minutes early. If you need to change it, call{" "}
          <a className="underline decoration-red underline-offset-4" href={`tel:${clinic.phone.tel}`}>
            {clinic.phone.display}
          </a>
          .
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-8 max-w-3xl space-y-8">
      <fieldset className="space-y-3">
        <legend className="eyebrow text-brown">What are you coming in for?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {REASONS.map((item) => {
            const pressed = reason === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={pressed}
                onClick={() => setReason(item.id)}
                className={`border px-3 py-3 text-left ${pressed ? "border-ink bg-paper" : "border-ink/15 bg-neutral/40"}`}
              >
                <span className="block text-sm font-medium">{item.title}</span>
                <span className="block text-xs text-ink-soft">{item.detail}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="space-y-3">
        <h3 className="eyebrow text-brown">Date</h3>
        {days === null && <p className="text-sm text-ink-soft">Checking the schedule…</p>}
        {loadError && (
          <p role="alert" className="text-sm text-red">
            {loadError}
          </p>
        )}
        {days !== null && !bookable && (
          <p className="text-sm text-ink-soft">
            Online times are not open yet. Call {clinic.phone.display} and the clinic will find you a visit.
          </p>
        )}
        {days !== null && bookable && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {days.map((day) => {
              const open = !day.closed && day.slots.length > 0;
              const selectedDay = day.date === date;
              return (
                <button
                  key={day.date}
                  type="button"
                  disabled={!open}
                  aria-pressed={selectedDay}
                  onClick={() => {
                    setDate(day.date);
                    setTime("");
                  }}
                  className={`min-w-20 shrink-0 border px-3 py-2 text-center ${
                    selectedDay
                      ? "border-ink bg-ink text-paper"
                      : open
                        ? "border-ink/15 bg-paper"
                        : "cursor-not-allowed border-ink/10 bg-neutral text-muted"
                  }`}
                >
                  <span className="block text-xs">{formatDay(day.date, { weekday: "short" })}</span>
                  <span className="block text-sm font-medium">{formatDay(day.date, { day: "numeric", month: "short" })}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {selected && (
        <div className="space-y-3">
          <h3 className="eyebrow text-brown">Time</h3>
          {selected.closed || selected.slots.length === 0 ? (
            <p className="text-sm text-ink-soft">
              {selected.closed ? "The clinic is closed that day." : "Those times are taken. Try another day."}
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {selected.slots.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  aria-pressed={time === slot}
                  onClick={() => setTime(slot)}
                  className={`border px-3 py-2 text-sm ${
                    time === slot ? "border-ink bg-ink text-paper" : "border-ink/15 bg-paper"
                  }`}
                >
                  {formatTime(slot)}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="eyebrow text-brown" htmlFor={`${baseId}-first`}>
            First name
          </label>
          <input
            id={`${baseId}-first`}
            autoComplete="given-name"
            required
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
            className="field"
          />
        </div>
        <div>
          <label className="eyebrow text-brown" htmlFor={`${baseId}-last`}>
            Last name
          </label>
          <input
            id={`${baseId}-last`}
            autoComplete="family-name"
            required
            value={lastName}
            onChange={(event) => setLastName(event.target.value)}
            className="field"
          />
        </div>
        <div>
          <label className="eyebrow text-brown" htmlFor={`${baseId}-phone`}>
            Mobile number
          </label>
          <input
            id={`${baseId}-phone`}
            type="tel"
            autoComplete="tel"
            required
            placeholder="09XX XXX XXXX"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className="field"
          />
        </div>
        <div>
          <label className="eyebrow text-brown" htmlFor={`${baseId}-email`}>
            Email, if you have one
          </label>
          <input
            id={`${baseId}-email`}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="field"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="eyebrow text-brown" htmlFor={`${baseId}-note`}>
            Anything we should know?
          </label>
          <textarea
            id={`${baseId}-note`}
            maxLength={300}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Pain, a preferred dentist, or a question"
            className="field"
          />
        </div>
        <div className="sr-only" aria-hidden>
          <label htmlFor={`${baseId}-company`}>Company</label>
          <input
            id={`${baseId}-company`}
            tabIndex={-1}
            autoComplete="off"
            value={company}
            onChange={(event) => setCompany(event.target.value)}
          />
        </div>
      </div>

      {formError && (
        <p role="alert" className="text-sm text-red">
          {formError}
        </p>
      )}

      <ArrowSubmit disabled={saving || !bookable || !date || !time}>{saving ? "Saving…" : "Confirm visit"}</ArrowSubmit>
    </form>
  );
}
