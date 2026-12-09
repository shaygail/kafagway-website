import { ClinicScheduler } from "@/components/sections/ClinicScheduler";
import { clinic } from "@/content/clinic";
import { bookingCopy } from "@/content/copy";

/**
 * The clinic scheduler from the patient-management app.
 * Open times are read from that system. A confirmed visit is saved on its schedule.
 */
export function FutureBooking() {
  const copy = bookingCopy;
  return (
    <section id="scheduler" aria-labelledby="scheduler-heading" className="border border-ink/15 p-6 sm:p-10">
      <p className="eyebrow text-brown">{copy.futureEyebrow}</p>
      <h2 id="scheduler-heading" className="mt-4 font-display text-3xl tracking-[-0.03em]">
        {copy.futureTitle}
      </h2>
      <p className="mt-4 max-w-xl text-ink-soft">{copy.futureBody}</p>
      <ClinicScheduler />
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-8 sm:gap-y-2">
        <a
          href={clinic.schedulerUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-red underline-offset-4"
        >
          Open the scheduler in a new tab
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
        <a
          href={clinic.facebook.url}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-red underline-offset-4"
        >
          Message the clinic on Facebook
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </div>
    </section>
  );
}
