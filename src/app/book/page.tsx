import { Suspense } from "react";
import { BookingFrame, BookingPlaceholder } from "@/components/sections/BookingFrame";
import { ClinicScheduler } from "@/components/sections/ClinicScheduler";
import { loadPublicSchedule } from "@/lib/public-schedule";
import { createMetadata } from "@/lib/metadata";
import { getSite } from "@/lib/site";

export async function generateMetadata() {
  const site = await getSite();
  return createMetadata({
    title: site.seo.book.title,
    description: site.seo.book.description,
    path: "/book",
  });
}

export default async function BookingPage() {
  const site = await getSite();
  if (!site.booking.open) {
    return (
      <BookingFrame summary={<p className="text-ink">Call the clinic to arrange a visit.</p>}>
        <a className="text-2xl tracking-[-0.03em]" href={`tel:${site.clinic.phone.tel}`}>
          {site.clinic.phone.display}
        </a>
      </BookingFrame>
    );
  }
  return (
    <Suspense fallback={<BookingPlaceholder />}>
      <ScheduledVisit />
    </Suspense>
  );
}

async function ScheduledVisit() {
  const schedule = await loadPublicSchedule();
  return <ClinicScheduler initial={schedule} />;
}
