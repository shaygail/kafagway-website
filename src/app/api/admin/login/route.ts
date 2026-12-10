import { NextResponse } from "next/server";
import { checkPassword, openSession, recordAttempt, sessionCookie, tooManyAttempts } from "@/lib/admin";
import { isCrossSiteWrite, visitorIp } from "@/lib/scheduler";

export async function POST(request: Request) {
  if (isCrossSiteWrite(request)) {
    return NextResponse.json({ error: "Cross-site request refused." }, { status: 403 });
  }
  const ip = visitorIp(request) ?? "";
  if (await tooManyAttempts(ip)) {
    return NextResponse.json({ error: "Too many sign-in attempts. Wait an hour and try again." }, { status: 429 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Enter the clinic password." }, { status: 400 });
  }
  const password = typeof body === "object" && body !== null && "password" in body && typeof body.password === "string" ? body.password : "";
  const result = await checkPassword(password);
  if (result === "missing") {
    return NextResponse.json({ error: "Set a clinic password before signing in." }, { status: 503 });
  }
  if (result === "wrong") {
    await recordAttempt(ip);
    return NextResponse.json({ error: "That password is not right." }, { status: 401 });
  }
  const token = await openSession();
  const cookie = sessionCookie(token);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(cookie.name, cookie.value, cookie.options);
  return response;
}
