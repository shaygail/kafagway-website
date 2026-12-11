import { readMedia } from "@/lib/site-store";

export async function GET(request: Request, context: { params: Promise<{ key: string }> }) {
  const { key } = await context.params;
  try {
    const media = await readMedia(key);
    if (!media) return new Response("Not found", { status: 404 });
    const bytes = Buffer.from(media.bytes);
    const headers = {
      "content-type": media.type,
      "cache-control": "public, max-age=3600",
      "accept-ranges": "bytes",
    };
    const range = request.headers.get("range");
    if (range && media.type.startsWith("video/")) {
      const match = /bytes=(\d+)-(\d*)/.exec(range);
      const size = bytes.byteLength;
      const start = match ? Number(match[1]) : 0;
      const end = match && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
      if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= size) {
        return new Response(null, { status: 416, headers: { "content-range": `bytes */${size}` } });
      }
      const slice = bytes.subarray(start, end + 1);
      return new Response(slice, {
        status: 206,
        headers: {
          ...headers,
          "content-range": `bytes ${start}-${end}/${size}`,
          "content-length": String(slice.byteLength),
        },
      });
    }
    return new Response(bytes, { headers });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
