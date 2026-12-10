import { readMedia } from "@/lib/site-store";

export async function GET(_request: Request, context: { params: Promise<{ key: string }> }) {
  const { key } = await context.params;
  try {
    const media = await readMedia(key);
    if (!media) return new Response("Not found", { status: 404 });
    return new Response(Buffer.from(media.bytes), {
      headers: {
        "content-type": media.type,
        "cache-control": "public, max-age=3600",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
