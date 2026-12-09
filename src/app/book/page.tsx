import { ClinicScheduler } from "@/components/sections/ClinicScheduler";
import { createMetadata } from "@/lib/metadata";

export const metadata = createMetadata({
  title: "Book a visit",
  description:
    "Book a visit at Kafagway Dental Center on the clinic schedule, or call the clinic. A confirmed visit is saved on that schedule.",
  path: "/book",
});

export default function BookingPage() {
  return <ClinicScheduler />;
}
