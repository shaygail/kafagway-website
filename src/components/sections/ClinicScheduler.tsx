"use client";

import { useEffect, useId, useState } from "react";
import { ArrowSubmit } from "@/components/ui/ArrowButton";
import { addressLines, clinic } from "@/content/clinic";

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
  const period = hours >= 12 ? "PM" : "AM";
  const hour = hours % 12 || 12;
  return `${hour}:${String(minutes).padStart(2, "0")} ${period}`;
}

function formatDay(iso: string, options: Intl.DateTimeFormatOptions) {
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(date);
}

const fieldClass =
  "w-full rounded-lg border border-ink/30 bg-transparent px-2.5 font-sans text-sm text-ink outline-none placeholder:text-brown focus-visible:border-red focus-visible:ring-3 focus-visible:ring-red/40";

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

  return (
    <div id="scheduler" className="bg-neutral/40">
      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_18rem] lg:py-12">
        <section>
          {confirmation ? (
            <div className="space-y-4">
              <p className="text-sm font-medium text-red">You are booked</p>
              <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">{confirmation.patientName}</h1>
              <p className="text-lg">
                {formatDay(confirmation.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                <span className="block text-brown">
                  {formatTime(confirmation.startTime)} – {formatTime(confirmation.endTime)} · {confirmation.type}
                </span>
              </p>
              <p className="text-sm text-brown">With {confirmation.providerName}</p>
              <p className="text-sm">
                Reference <span className="font-medium">{confirmation.reference}</span>
              </p>
              <p className="max-w-xl text-sm text-brown">
                This visit is on the clinic schedule. Please arrive a few minutes early. If you need to change it, call{" "}
                {clinic.phone.display}.
              </p>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-8">
              <div>
                <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">Book a visit</h1>
                <p className="mt-2 max-w-xl text-sm text-brown">
                  Choose a reason and an open time. The visit is saved on the clinic schedule straight away. Times are
                  Philippine time.
                </p>
              </div>

              <fieldset className="space-y-3">
                <legend className="text-sm font-medium">What are you coming in for?</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {REASONS.map((item) => {
                    const pressed = reason === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={pressed}
                        onClick={() => setReason(item.id)}
                        className={`rounded-lg border px-3 py-3 text-left ${
                          pressed ? "border-ink bg-paper" : "border-ink/15 bg-paper/60 hover:bg-paper"
                        }`}
                      >
                        <span className="block text-sm font-medium">{item.title}</span>
                        <span className="block text-xs text-brown">{item.detail}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div className="space-y-3">
                <h2 className="text-sm font-medium">Date</h2>
                {days === null && <p className="text-sm text-brown">Checking the schedule…</p>}
                {loadError && (
                  <p role="alert" className="text-sm text-red">
                    {loadError}
                  </p>
                )}
                {days !== null && !bookable && (
                  <p className="text-sm text-brown">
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
                          className={`min-w-20 shrink-0 rounded-lg border px-3 py-2 text-center ${
                            selectedDay
                              ? "border-ink bg-ink text-paper"
                              : open
                                ? "border-ink/15 bg-paper hover:bg-neutral"
                                : "cursor-not-allowed border-ink/10 bg-neutral/50 text-brown"
                          }`}
                        >
                          <span className="block text-xs">{formatDay(day.date, { weekday: "short" })}</span>
                          <span className="block text-sm font-medium">
                            {formatDay(day.date, { day: "numeric", month: "short" })}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {selected && (
                <div className="space-y-3">
                  <h2 className="text-sm font-medium">Time</h2>
                  {selected.closed || selected.slots.length === 0 ? (
                    <p className="text-sm text-brown">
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
                          className={`rounded-full border px-3 py-2 text-sm ${
                            time === slot ? "border-ink bg-ink text-paper" : "border-ink/15 bg-paper hover:bg-neutral"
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
                <div className="space-y-2">
                  <label className="text-sm font-medium" htmlFor={`${baseId}-first`}>
                    First name
                  </label>
                  <input
                    id={`${baseId}-first`}
                    autoComplete="given-name"
                    required
                    value={firstName}
                    onChange={(event) => setFirstName(event.target.value)}
                    className={`${fieldClass} h-8`}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium" htmlFor={`${baseId}-last`}>
                    Last name
                  </label>
                  <input
                    id={`${baseId}-last`}
                    autoComplete="family-name"
                    required
                    value={lastName}
                    onChange={(event) => setLastName(event.target.value)}
                    className={`${fieldClass} h-8`}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium" htmlFor={`${baseId}-phone`}>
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
                    className={`${fieldClass} h-8`}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium" htmlFor={`${baseId}-email`}>
                    Email, if you have one
                  </label>
                  <input
                    id={`${baseId}-email`}
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className={`${fieldClass} h-8`}
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <label className="text-sm font-medium" htmlFor={`${baseId}-note`}>
                    Anything we should know?
                  </label>
                  <textarea
                    id={`${baseId}-note`}
                    maxLength={300}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="Pain, a preferred dentist, or a question"
                    className={`${fieldClass} min-h-16 py-2`}
                  />
                </div>
                <div className="hidden" aria-hidden="true">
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
                <p role="alert" className="rounded-md bg-red/10 px-3 py-2 text-sm text-red">
                  {formError}
                </p>
              )}

              <ArrowSubmit disabled={saving || !bookable || !date || !time}>
                {saving ? "Saving…" : "Confirm visit"}
              </ArrowSubmit>
            </form>
          )}
        </section>

        <aside className="h-fit space-y-4 rounded-xl border border-ink/15 bg-paper p-5 text-sm">
          <p className="font-medium">{clinic.name}</p>
          <p className="text-brown">{addressLines().join(", ")}</p>
          <p>
            <a href={`tel:${clinic.phone.tel}`} className="font-medium">
              {clinic.phone.display}
            </a>
            <br />
            <a href={`mailto:${clinic.email}`} className="text-brown">
              {clinic.email}
            </a>
          </p>
          <p className="text-brown">
            {clinic.hours.entries.map((entry) => `${entry.label}, ${entry.hours}`).join(". ")}.
          </p>
          <p className="text-brown">Each online visit is 30 minutes. To change or cancel, call the clinic.</p>
          <p>
            <a
              href={clinic.schedulerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-brown underline underline-offset-4"
            >
              Open the scheduler in a new tab
            </a>
          </p>
          <p>
            <a
              href={clinic.facebook.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-brown underline underline-offset-4"
            >
              Message the clinic on Facebook
            </a>
          </p>
        </aside>
      </div>
    </div>
  );
}
