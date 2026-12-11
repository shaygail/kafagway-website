import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { hasSession, savesWillLast } from "@/lib/admin";
import { isCrossSiteWrite } from "@/lib/scheduler";
import { SiteInputError, deleteMedia, saveMedia } from "@/lib/site-store";

export async function POST(request: Request) {
  if (isCrossSiteWrite(request)) {
    return NextResponse.json({ error: "Cross-site request refused." }, { status: 403 });
  }
  if (!(await hasSession())) return NextResponse.json({ error: "Sign in again." }, { status: 401 });
  if (!savesWillLast()) {
    return NextResponse.json(
      { error: "Connect the clinic database before uploading a photograph. Otherwise it would not last." },
      { status: 503 },
    );
  }
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "The photograph could not be read." }, { status: 400 });
  }
  const key = typeof form.get("key") === "string" ? form.get("key")!.toString() : "";
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a photograph." }, { status: 400 });
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const saved = await saveMedia(key, bytes, file.type);
    revalidateTag("site-content", { expire: 0 });
    return NextResponse.json({ ok: true, video: saved.video });
  } catch (error) {
    const message = error instanceof SiteInputError ? error.message : "The photograph could not be saved.";
    const status = error instanceof SiteInputError ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(request: Request) {
  if (isCrossSiteWrite(request)) {
    return NextResponse.json({ error: "Cross-site request refused." }, { status: 403 });
  }
  if (!(await hasSession())) return NextResponse.json({ error: "Sign in again." }, { status: 401 });
  const key = new URL(request.url).searchParams.get("key") ?? "";
  try {
    await deleteMedia(key);
  } catch (error) {
    const message = error instanceof SiteInputError ? error.message : "The photograph could not be removed.";
    return NextResponse.json({ error: message }, { status: error instanceof SiteInputError ? 400 : 500 });
  }
  revalidateTag("site-content", { expire: 0 });
  return NextResponse.json({ ok: true });
}
