/**
 * The public booking API on the patient-management scheduler.
 * Open times and confirmed visits live there. This site does not invent slots.
 */
export function schedulerApiUrl(search = ""): URL {
  const page = process.env.NEXT_PUBLIC_BOOKING_URL || "https://kafagway-px.vercel.app/book";
  return new URL(`/api/book${search}`, new URL(page).origin);
}

export type ScheduleDay = { date: string; closed: boolean; slots: string[] };

export type PublicSchedule = {
  days: ScheduleDay[];
  bookable: boolean;
  error: string | null;
};

export function visitorIp(request: Request): string | null {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const real = request.headers.get("x-real-ip")?.trim();
  const ip = forwarded || real || "";
  return ip ? ip.slice(0, 64) : null;
}

/** Refuse a browser write that did not come from this site. A missing header is allowed. */
export function isCrossSiteWrite(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  return Boolean(site && site !== "same-origin" && site !== "none");
}
