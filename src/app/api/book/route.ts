import { isCrossSiteWrite, schedulerApiUrl, visitorIp } from "@/lib/scheduler";
import { getSite } from "@/lib/site";

function upstreamHeaders(request: Request): Headers {
  const headers = new Headers({ accept: "application/json" });
  const ip = visitorIp(request);
  if (ip) {
    headers.set("x-forwarded-for", ip);
    headers.set("x-real-ip", ip);
  }
  return headers;
}

async function proxy(request: Request, target: URL, init: RequestInit) {
  try {
    const response = await fetch(target, { ...init, cache: "no-store" });
    const text = await response.text();
    return new Response(text || "{}", {
      status: response.status,
      headers: {
        "content-type": "application/json",
        "cache-control": "no-store",
      },
    });
  } catch {
    return Response.json({ error: "Could not reach the clinic schedule." }, { status: 502 });
  }
}

/** Open times from the clinic scheduler. No patient names are included. */
export async function GET(request: Request) {
  const from = new URL(request.url).searchParams.get("from") ?? "";
  const target = schedulerApiUrl();
  if (/^\d{4}-\d{2}-\d{2}$/.test(from)) target.searchParams.set("from", from);
  return proxy(request, target, { headers: upstreamHeaders(request) });
}

/** Save a confirmed visit on the clinic schedule. */
export async function POST(request: Request) {
  if (isCrossSiteWrite(request)) {
    return Response.json({ error: "Cross-site request refused." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Booking details must be JSON." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return Response.json({ error: "Booking details must be JSON." }, { status: 400 });
  }
  const site = await getSite();
  if (!site.booking.open) {
    return Response.json({ error: "Online booking is paused. Please call the clinic." }, { status: 403 });
  }

  const headers = upstreamHeaders(request);
  headers.set("content-type", "application/json");
  return proxy(request, schedulerApiUrl(), {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}
