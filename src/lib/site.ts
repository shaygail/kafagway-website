import { cacheLife, cacheTag } from "next/cache";
import { defaultDocument, toPublic, type PublicSite } from "@/content/site-document";
import { mediaCatalog, readDocument } from "@/lib/site-store";

export async function getSite(): Promise<PublicSite> {
  "use cache";
  cacheTag("site-content");
  cacheLife("minutes");
  try {
    const [{ document }, catalog] = await Promise.all([readDocument(), mediaCatalog()]);
    return toPublic(document, new Set(catalog.keys), new Set(catalog.videos));
  } catch {
    return toPublic(defaultDocument(), new Set());
  }
}
