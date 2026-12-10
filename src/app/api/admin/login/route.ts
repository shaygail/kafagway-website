import { NextResponse } from "next/server";
import { checkPassword, openSession, recordAttempt, sessionCookie, tooManyAttempts } from "@/lib/admin";
import { hostedWithoutDatabase } from "@/lib/db";
import { isCrossSiteWrite, visitorIp } from "@/lib/scheduler";

const databaseError = "The clinic database could not be opened. The public site is still using its published pages.";

function databaseDetail(error: unknown): string {
  const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
  if (code === "PLACEHOLDER") {
    return "POSTGRES_URL still contains [YOUR-DATABASE-PASSWORD]. Copy POSTGRES_URL from the patient-schedule project, paste it over this project’s value, and redeploy.";
  }
  if (code === "28P01") {
    const where = error instanceof Error && error.message ? ` (${error.message})` : "";
    return `The database refused the saved connection${where}. Copy POSTGRES_URL from the patient-schedule project, paste it over this project’s POSTGRES_URL, and redeploy. That is separate from the editor password.`;
  }
  return databaseError;
}

export async function POST(request: Request) {
  if (isCrossSiteWrite(request)) {
    return NextResponse.json({ error: "Cross-site request refused." }, { status: 403 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Enter the clinic password." }, { status: 400 });
  }
  const password = typeof body === "object" && body !== null && "password" in body && typeof body.password === "string" ? body.password : "";

  if (hostedWithoutDatabase()) {
    const result = await checkPassword(password);
    if (result === "missing") {
      return NextResponse.json({ error: "Set a clinic password before signing in." }, { status: 503 });
    }
    if (result === "wrong") {
      return NextResponse.json({ error: "That password is not right." }, { status: 401 });
    }
    return NextResponse.json(
      {
        error:
          "The clinic database is not connected, so the editor cannot open. Add the same database URL the patient schedule uses, then try again.",
      },
      { status: 503 },
    );
  }

  try {
    const ip = visitorIp(request) ?? "";
    if (await tooManyAttempts(ip)) {
      return NextResponse.json({ error: "Too many sign-in attempts. Wait an hour and try again." }, { status: 429 });
    }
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
  } catch (error) {
    return NextResponse.json({ error: databaseDetail(error) }, { status: 503 });
  }
}
