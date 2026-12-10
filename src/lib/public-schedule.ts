import type { PublicSchedule, ScheduleDay } from "@/lib/scheduler";

/** Open times from the clinic scheduler. Nothing here is invented. */
export async function loadPublicSchedule(): Promise<PublicSchedule> {
  const page = process.env.NEXT_PUBLIC_BOOKING_URL || "https://kafagway-px.vercel.app/book";
  const url = new URL("/api/book", new URL(page).origin);
  try {
    const response = await fetch(url, { cache: "no-store" });
    const body = (await response.json().catch(() => ({}))) as {
      days?: ScheduleDay[];
      bookable?: boolean;
      error?: string;
    };
    if (!response.ok) {
      return { days: [], bookable: false, error: body.error ?? "Could not read open times." };
    }
    return { days: body.days ?? [], bookable: body.bookable !== false, error: null };
  } catch {
    return { days: [], bookable: false, error: "Could not reach the clinic schedule." };
  }
}
