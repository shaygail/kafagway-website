"use client";

import { useEffect, useId, useState } from "react";
import { ArrowSubmit } from "@/components/ui/ArrowButton";
import { BookingFrame } from "@/components/sections/BookingFrame";
import { useSite } from "@/components/site/SiteProvider";
import { cn } from "@/lib/cn";
import type { PublicSchedule, ScheduleDay } from "@/lib/scheduler";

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

function firstOpenDate(days: ScheduleDay[]) {
  return days.find((day) => !day.closed && day.slots.length > 0)?.date ?? "";
}

const fieldClass =
  "h-12 w-full border border-ink/15 bg-paper px-3 text-base text-ink outline-none transition-colors placeholder:text-muted focus-visible:border-ink";

export function ClinicScheduler({ initial }: { initial: PublicSchedule }) {
  const site = useSite();
  const clinic = site.clinic;
  const visitReasons = site.reasons;
  const baseId = useId();
  const formId = `${baseId}-form`;
  const [days, setDays] = useState(initial.days);
  const [bookable, setBookable] = useState(initial.bookable);
  const loadError = initial.error;
  const [reason, setReason] = useState(visitReasons[0]?.id ?? "Consultation");
  const [date, setDate] = useState(() => firstOpenDate(initial.days));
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
        const body = (await response.json()) as { days?: ScheduleDay[]; bookable?: boolean };
        if (!response.ok || controller.signal.aborted || !body.days) return;
        setDays(body.days);
        setBookable(body.bookable !== false);
        setDate((current) => (body.days?.some((day) => day.date === current) ? current : firstOpenDate(body.days ?? [])));
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  const selected = days.find((day) => day.date === date);
  const reasonLabel = visitReasons.find((item) => item.id === reason)?.title ?? reason;

  async function refreshDays(from: string) {
    const response = await fetch(`/api/book?from=${from}`, { cache: "no-store" });
    const next = (await response.json().catch(() => ({}))) as { days?: ScheduleDay[]; bookable?: boolean };
    if (next.days) {
      setDays(next.days);
      setBookable(next.bookable !== false);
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

  const summary = confirmation ? (
    <p>
      <span className="block text-base font-medium">{confirmation.patientName}</span>
      <span className="mt-1 block text-brown">
        {formatDay(confirmation.date, { weekday: "long", day: "numeric", month: "long" })}
        <br />
        {formatTime(confirmation.startTime)} – {formatTime(confirmation.endTime)}
      </span>
    </p>
  ) : (
    <p>
      <span className="block text-base font-medium">{reasonLabel}</span>
      <span className="mt-1 block text-brown">
        {date ? formatDay(date, { weekday: "long", day: "numeric", month: "long" }) : "Choose a day"}
        <br />
        {time ? formatTime(time) : "Choose a time"}
      </span>
    </p>
  );

  return (
    <BookingFrame summary={summary}>
      {confirmation ? (
        <div className="space-y-4">
          <p className="text-sm font-medium text-red">You are booked</p>
          <p className="text-3xl tracking-[-0.04em]">{confirmation.patientName}</p>
          <p className="text-lg">
            {formatDay(confirmation.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            <span className="block text-brown">
              {formatTime(confirmation.startTime)} – {formatTime(confirmation.endTime)} ·{" "}
              {visitReasons.find((item) => item.id === confirmation.type)?.title ?? confirmation.type}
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
        <form id={formId} onSubmit={submit} className="space-y-10">
          <fieldset className="space-y-3">
            <legend className="text-xs font-semibold tracking-[0.16em] text-brown uppercase">1 · Reason</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {visitReasons.map((item) => {
                const pressed = reason === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={pressed}
                    onClick={() => setReason(item.id)}
                    className={cn(
                      "border px-4 py-4 text-left transition-colors",
                      pressed ? "border-ink bg-ink text-paper" : "border-ink/15 bg-paper hover:border-ink/40",
                    )}
                  >
                    <span className="block text-sm font-medium">{item.title}</span>
                    <span className={cn("block text-xs", pressed ? "text-paper/70" : "text-brown")}>{item.detail}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="space-y-3">
            <h2 className="text-xs font-semibold tracking-[0.16em] text-brown uppercase">2 · Day</h2>
            {loadError && (
              <p role="alert" className="text-sm text-red">
                {loadError}
              </p>
            )}
            {!loadError && !bookable && (
              <p className="text-sm text-brown">
                Online times are not open yet. Call {clinic.phone.display} and the clinic will find you a visit.
              </p>
            )}
            {bookable && days.length > 0 && (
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
                      className={cn(
                        "h-[4.5rem] w-20 shrink-0 border text-center",
                        selectedDay
                          ? "border-ink bg-ink text-paper"
                          : open
                            ? "border-ink/15 bg-paper hover:border-ink/40"
                            : "cursor-not-allowed border-ink/10 bg-neutral/60 text-muted",
                      )}
                    >
                      <span className="block text-[0.7rem] tracking-wide uppercase">
                        {formatDay(day.date, { weekday: "short" })}
                      </span>
                      <span className="mt-0.5 block text-sm font-medium">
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
              <h2 className="text-xs font-semibold tracking-[0.16em] text-brown uppercase">3 · Time</h2>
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
                      className={cn(
                        "h-11 min-w-[5.75rem] rounded-full border px-3 text-sm",
                        time === slot
                          ? "border-ink bg-ink text-paper"
                          : "border-ink/15 bg-paper hover:border-ink/40",
                      )}
                    >
                      {formatTime(slot)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="space-y-4">
            <h2 className="text-xs font-semibold tracking-[0.16em] text-brown uppercase">4 · Your details</h2>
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
                  className={fieldClass}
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
                  className={fieldClass}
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
                  className={fieldClass}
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
                  className={fieldClass}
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
                  className={`${fieldClass} h-auto min-h-24 py-3`}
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
          </div>

          {formError && (
            <p role="alert" className="border border-red/30 bg-red/10 px-3 py-2 text-sm text-red">
              {formError}
            </p>
          )}

          <ArrowSubmit disabled={saving || !bookable || !date || !time}>
            {saving ? "Saving…" : "Confirm visit"}
          </ArrowSubmit>
        </form>
      )}
    </BookingFrame>
  );
}
