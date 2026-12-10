import { NextResponse } from "next/server";
import { clearSession } from "@/lib/admin";
import { isCrossSiteWrite } from "@/lib/scheduler";

export async function POST(request: Request) {
  if (isCrossSiteWrite(request)) {
    return NextResponse.json({ error: "Cross-site request refused." }, { status: 403 });
  }
  try {
    await clearSession();
  } catch {
    // Still clear the cookie below.
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set("kdc_admin", "", { httpOnly: true, path: "/", maxAge: 0 });
  return response;
}
