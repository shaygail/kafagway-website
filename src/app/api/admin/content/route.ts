import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { hasSession, savesWillLast } from "@/lib/admin";
import { isCrossSiteWrite } from "@/lib/scheduler";
import { SiteInputError, saveDocument } from "@/lib/site-store";

export async function PUT(request: Request) {
  if (isCrossSiteWrite(request)) {
    return NextResponse.json({ error: "Cross-site request refused." }, { status: 403 });
  }
  if (!(await hasSession())) {
    return NextResponse.json({ error: "Sign in again." }, { status: 401 });
  }
  if (!savesWillLast()) {
    return NextResponse.json(
      {
        error:
          "This server is not connected to the clinic database, so a change would disappear. Use the same database connection as the patient schedule.",
      },
      { status: 503 },
    );
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "The clinic details could not be read." }, { status: 400 });
  }
  const payload = typeof body === "object" && body !== null ? (body as { document?: unknown; updateHoursFaq?: unknown }) : {};
  try {
    await saveDocument(payload.document, payload.updateHoursFaq === true);
  } catch (error) {
    const message = error instanceof SiteInputError ? error.message : "The clinic details could not be saved.";
    const status = error instanceof SiteInputError ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
  revalidateTag("site-content", { expire: 0 });
  return NextResponse.json({ ok: true });
}
