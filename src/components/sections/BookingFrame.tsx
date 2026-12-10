import { addressLines, clinic } from "@/content/clinic";

export const visitReasons = [
  { id: "Consultation", title: "Consultation", detail: "Talk through a concern" },
  { id: "New Patient Exam", title: "New patient exam", detail: "First visit at the clinic" },
  { id: "Prophylaxis", title: "Cleaning", detail: "Oral prophylaxis" },
  { id: "Follow-up", title: "Follow-up", detail: "After a recent visit" },
  { id: "Recall", title: "Recall", detail: "Routine check" },
] as const;

export function BookingFrame({
  children,
  summary,
}: {
  children: React.ReactNode;
  summary: React.ReactNode;
}) {
  return (
    <div className="bg-paper">
      <div className="shell grid items-start gap-12 py-10 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-16 lg:py-14">
        <div>
          <p className="eyebrow text-brown">Booking</p>
          <h1 className="mt-3 max-w-[12ch] text-[2.5rem] leading-[0.95] font-normal tracking-[-0.05em] sm:text-5xl">
            Book a visit
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-soft">
            Choose a reason and an open time. The visit is saved on the clinic schedule straight away. Times are
            Philippine time, and each visit is 30 minutes.
          </p>
          <div className="mt-10">{children}</div>
        </div>
        <aside className="border border-ink/10 bg-neutral/40 p-6 lg:sticky lg:top-[calc(var(--header)+1.25rem)]">
          <p className="text-xs font-semibold tracking-[0.16em] text-brown uppercase">Your visit</p>
          <div className="mt-3 text-sm leading-relaxed">{summary}</div>
          <div className="mt-6 space-y-3 border-t border-ink/10 pt-6 text-sm">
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
            <p className="text-brown">To change or cancel, call the clinic.</p>
            <p>
              <a
                href={clinic.schedulerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-brown underline decoration-ink/20 underline-offset-4"
              >
                Open the scheduler in a new tab
              </a>
            </p>
            <p>
              <a
                href={clinic.facebook.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-brown underline decoration-ink/20 underline-offset-4"
              >
                Message the clinic on Facebook
              </a>
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

export function BookingPlaceholder() {
  return (
    <BookingFrame summary={<p className="text-ink">Choose a day and a time.</p>}>
      <div className="space-y-10" aria-busy="true" aria-live="polite">
        <section className="space-y-3">
          <h2 className="text-xs font-semibold tracking-[0.16em] text-brown uppercase">1 · Reason</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {visitReasons.map((item, index) => (
              <div
                key={item.id}
                className={`border px-4 py-4 ${index === 0 ? "border-ink bg-ink text-paper" : "border-ink/15 bg-paper"}`}
              >
                <span className="block text-sm font-medium">{item.title}</span>
                <span className={`block text-xs ${index === 0 ? "text-paper/70" : "text-brown"}`}>{item.detail}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="space-y-3">
          <h2 className="text-xs font-semibold tracking-[0.16em] text-brown uppercase">2 · Day</h2>
          <div className="flex gap-2 overflow-hidden" aria-hidden>
            {Array.from({ length: 7 }, (_, index) => (
              <div key={index} className="h-[4.5rem] w-20 shrink-0 animate-pulse bg-neutral" />
            ))}
          </div>
        </section>
        <section className="space-y-3">
          <h2 className="text-xs font-semibold tracking-[0.16em] text-brown uppercase">3 · Time</h2>
          <div className="flex flex-wrap gap-2" aria-hidden>
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="h-11 w-[5.75rem] animate-pulse rounded-full bg-neutral" />
            ))}
          </div>
        </section>
        <section className="space-y-4">
          <h2 className="text-xs font-semibold tracking-[0.16em] text-brown uppercase">4 · Your details</h2>
          <div className="grid gap-4 sm:grid-cols-2" aria-hidden>
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="h-12 animate-pulse bg-neutral" />
            ))}
            <div className="h-24 animate-pulse bg-neutral sm:col-span-2" />
          </div>
        </section>
      </div>
    </BookingFrame>
  );
}

