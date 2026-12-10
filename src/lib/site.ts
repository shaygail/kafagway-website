import { cacheLife, cacheTag } from "next/cache";
import { defaultDocument, toPublic, type PublicSite } from "@/content/site-document";
import { mediaKeys, readDocument } from "@/lib/site-store";

export async function getSite(): Promise<PublicSite> {
  "use cache";
  cacheTag("site-content");
  cacheLife("minutes");
  try {
    const [{ document }, keys] = await Promise.all([readDocument(), mediaKeys()]);
    return toPublic(document, new Set(keys));
  } catch {
    return toPublic(defaultDocument(), new Set());
  }
}
