import { randomBytes } from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { hasSession, savesWillLast } from "@/lib/admin";
import { sql } from "@/lib/db";
import { isCrossSiteWrite } from "@/lib/scheduler";
import { PHOTO_BYTES, SiteInputError, VIDEO_BYTES, mediaKeyAllowed, saveMedia } from "@/lib/site-store";

const CHUNK_BYTES = 1_500_000;

function refused() {
  return NextResponse.json({ error: "Cross-site request refused." }, { status: 403 });
}

async function guard(request: Request): Promise<NextResponse | null> {
  if (isCrossSiteWrite(request)) return refused();
  if (!(await hasSession())) return NextResponse.json({ error: "Sign in again." }, { status: 401 });
  if (!savesWillLast()) {
    return NextResponse.json(
      { error: "Connect the clinic database before uploading. Otherwise it would not last." },
      { status: 503 },
    );
  }
  return null;
}

function fail(error: unknown, fallback: string) {
  const message = error instanceof SiteInputError ? error.message : fallback;
  return NextResponse.json({ error: message }, { status: error instanceof SiteInputError ? 400 : 500 });
}

export async function POST(request: Request) {
  const blocked = await guard(request);
  if (blocked) return blocked;

  const contentType = request.headers.get("content-type") ?? "";
  try {
    await sql("delete from website_media_uploads where created_at < now() - interval '2 hours'");
    await sql(
      "delete from website_media_chunks where upload_id not in (select id from website_media_uploads)",
    );

    if (contentType.includes("application/json")) {
      const body = (await request.json()) as { action?: string; key?: string; size?: number; id?: string };
      if (body.action === "start") {
        const key = typeof body.key === "string" ? body.key : "";
        const size = typeof body.size === "number" ? body.size : 0;
        if (!mediaKeyAllowed(key)) throw new SiteInputError("That file does not belong to a frame on the site.");
        if (!Number.isInteger(size) || size < 1) throw new SiteInputError("Choose a file.");
        if (size > VIDEO_BYTES) throw new SiteInputError("Use a video under 25 MB. An MP4 is the reliable choice.");
        if (size > PHOTO_BYTES && key !== "heroDental" && key !== "closingVisit") {
          throw new SiteInputError("Use a photograph under 6 MB.");
        }
        const id = randomBytes(16).toString("hex");
        await sql("insert into website_media_uploads (id, key, byte_size) values ($1, $2, $3)", [id, key, size]);
        return NextResponse.json({ id });
      }
      if (body.action === "finish") {
        const id = typeof body.id === "string" ? body.id : "";
        const uploads = await sql<{ key: string; byte_size: number }>(
          "select key, byte_size from website_media_uploads where id = $1",
          [id],
        );
        const upload = uploads[0];
        if (!upload) throw new SiteInputError("That upload expired. Choose the file again.");
        const chunks = await sql<{ bytes: Uint8Array | Buffer }>(
          "select bytes from website_media_chunks where upload_id = $1 order by idx",
          [id],
        );
        const parts = chunks.map((chunk) => Buffer.from(chunk.bytes));
        const bytes = Buffer.concat(parts);
        if (bytes.byteLength !== Number(upload.byte_size)) {
          throw new SiteInputError("The upload did not finish. Choose the file again.");
        }
        const saved = await saveMedia(upload.key, bytes, "");
        await sql("delete from website_media_chunks where upload_id = $1", [id]);
        await sql("delete from website_media_uploads where id = $1", [id]);
        revalidateTag("site-content", { expire: 0 });
        return NextResponse.json({ ok: true, video: saved.video });
      }
      throw new SiteInputError("That upload could not be read.");
    }

    const form = await request.formData();
    const id = typeof form.get("id") === "string" ? String(form.get("id")) : "";
    const index = Number(form.get("index"));
    const file = form.get("file");
    if (!id || !Number.isInteger(index) || index < 0 || !(file instanceof File)) {
      throw new SiteInputError("That piece of the file could not be read.");
    }
    if (file.size < 1 || file.size > CHUNK_BYTES) throw new SiteInputError("That piece of the file is the wrong size.");
    const uploads = await sql<{ byte_size: number }>("select byte_size from website_media_uploads where id = $1", [id]);
    if (!uploads[0]) throw new SiteInputError("That upload expired. Choose the file again.");
    const maxIndex = Math.ceil(Number(uploads[0].byte_size) / 1_200_000);
    if (index > maxIndex) throw new SiteInputError("That piece of the file could not be read.");
    const bytes = Buffer.from(await file.arrayBuffer());
    await sql(
      `insert into website_media_chunks (upload_id, idx, bytes)
       values ($1, $2, $3)
       on conflict (upload_id, idx) do update set bytes = excluded.bytes`,
      [id, index, bytes],
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    return fail(error, "The file could not be saved.");
  }
}
