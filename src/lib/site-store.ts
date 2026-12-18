import {
  DAY_NAMES,
  FILM_KEYS,
  PHOTO_KEYS,
  REASON_IDS,
  defaultDocument,
  hoursSentence,
  type DayHours,
  type FaqItem,
  type PhotoKey,
  type Piece,
  type ServiceItem,
  type SiteDocument,
  type TeamMember,
} from "@/content/site-document";
import { sql, transaction, type Sql } from "@/lib/db";

export class SiteInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SiteInputError";
  }
}

function record(value: unknown, message: string): Record<string, unknown> {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) return value as Record<string, unknown>;
  throw new SiteInputError(message);
}

function text(value: unknown, max: number, fallback = ""): string {
  if (typeof value !== "string") return fallback;
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

function paragraph(value: unknown, max: number, fallback = ""): string {
  if (typeof value !== "string") return fallback;
  return value.replace(/\r\n/g, "\n").trim().slice(0, max);
}

function flag(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function httpsUrl(value: unknown, fallback: string): string {
  const next = text(value, 400, "");
  if (!/^https:\/\/[^\s]+$/i.test(next)) return fallback;
  return next;
}

function phoneTel(value: unknown, fallback: string): string {
  const next = text(value, 24, "");
  if (!/^\+?[0-9][0-9\s()-]{5,22}$/.test(next)) return fallback;
  return next.replace(/\s+/g, "");
}

function clock(value: unknown): string | null {
  const next = text(value, 5, "");
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(next) ? next : null;
}

function idOf(value: unknown, fallback: string): string {
  const next = text(value, 64, "").toLowerCase();
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(next) ? next : fallback;
}

function isPhoto(value: unknown): value is PhotoKey {
  return typeof value === "string" && (PHOTO_KEYS as readonly string[]).includes(value);
}

function pieces(value: unknown, max: number, label: string): Piece[] {
  if (!Array.isArray(value)) throw new SiteInputError(`Add the ${label} as a list.`);
  if (value.length > max) throw new SiteInputError(`Keep the ${label} to ${max}.`);
  const seen = new Set<string>();
  return value.map((item, index) => {
    const row = record(item, `One of the ${label} is not valid.`);
    let id = idOf(row.id, `item-${index + 1}`);
    while (seen.has(id)) id = `${id}-${index + 1}`;
    seen.add(id);
    const title = text(row.title, 120);
    if (!title) throw new SiteInputError(`Enter a title for each of the ${label}.`);
    return { id, title, body: paragraph(row.body, 1200), hidden: flag(row.hidden, false) };
  });
}

function hoursFrom(value: unknown): DayHours[] {
  if (!Array.isArray(value) || value.length !== 7) {
    throw new SiteInputError("Enter hours for every day of the week.");
  }
  const seen = new Set<number>();
  const days = value.map((item) => {
    const day = record(item, "A clinic day is not valid.");
    const weekday = typeof day.weekday === "number" ? day.weekday : Number.NaN;
    if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6 || seen.has(weekday)) {
      throw new SiteInputError("Enter hours for every day of the week.");
    }
    seen.add(weekday);
    if (day.closed === true) return { weekday, opens: "09:00", closes: "17:00", closed: true };
    const opens = clock(day.opens);
    const closes = clock(day.closes);
    if (!opens || !closes || opens >= closes) {
      throw new SiteInputError(`${DAY_NAMES[weekday]} needs a closing time after opening.`);
    }
    return { weekday, opens, closes, closed: false };
  });
  return days.sort((left, right) => left.weekday - right.weekday);
}

export function sanitizeDocument(input: unknown, updateHoursFaq: boolean): SiteDocument {
  const base = defaultDocument();
  const body = record(input, "The clinic details are missing.");
  const clinicIn = record(body.clinic, "Clinic details are missing.");
  const name = text(clinicIn.name, 80);
  if (name.length < 2) throw new SiteInputError("Enter the clinic name.");
  const email = text(clinicIn.email, 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new SiteInputError("Enter a valid email address.");
  const phoneDisplay = text(clinicIn.phoneDisplay, 40);
  if (phoneDisplay.length < 6) throw new SiteInputError("Enter the clinic phone number.");
  const latitude = typeof clinicIn.latitude === "number" ? clinicIn.latitude : Number(clinicIn.latitude);
  const longitude = typeof clinicIn.longitude === "number" ? clinicIn.longitude : Number(clinicIn.longitude);
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) throw new SiteInputError("Enter a map latitude.");
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) throw new SiteInputError("Enter a map longitude.");

  const homeIn = record(body.home, "Home text is missing.");
  const hero = record(homeIn.hero, "The homepage headline is missing.");
  const introduction = record(homeIn.introduction, "The introduction is missing.");
  const homeServices = record(homeIn.services, "The services introduction is missing.");
  const why = record(homeIn.why, "The homepage points are missing.");
  const homeAbout = record(homeIn.about, "The homepage clinic note is missing.");
  const journey = record(homeIn.journey, "The visit steps are missing.");
  const location = record(homeIn.location, "The location text is missing.");
  const closing = record(homeIn.closing, "The closing invitation is missing.");
  const aboutIn = record(body.about, "The about page is missing.");
  const servicesPage = record(body.servicesPage, "The services page is missing.");
  const contactIn = record(body.contact, "The contact page is missing.");
  const privacyIn = record(body.privacy, "The privacy notice is missing.");
  const seoIn = record(body.seo, "The page descriptions are missing.");
  const altsIn = record(body.alts ?? {}, "Photograph descriptions are missing.");

  if (!Array.isArray(body.reasons)) throw new SiteInputError("The visit reasons are missing.");
  const reasonInput = body.reasons;
  const reasons = REASON_IDS.map((id) => {
    const found = reasonInput.find((item) => record(item, "A visit reason is not valid.").id === id);
    const row = record(found, "Each visit type has to stay on the list. You can rename or hide it.");
    const title = text(row.title, 80);
    if (!title) throw new SiteInputError("Enter a name for each visit reason.");
    return { id, title, detail: text(row.detail, 120), hidden: flag(row.hidden, false) };
  });

  if (!Array.isArray(body.services)) throw new SiteInputError("The services are missing.");
  if (body.services.length > 20) throw new SiteInputError("Keep the services list to 20.");
  const serviceIds = new Set<string>();
  const services: ServiceItem[] = body.services.map((item, index) => {
    const row = record(item, "A service is not valid.");
    let id = idOf(row.id, `service-${index + 1}`);
    while (serviceIds.has(id)) id = `${id}-${index + 1}`;
    serviceIds.add(id);
    const title = text(row.title, 120);
    if (!title) throw new SiteInputError("Enter a title for each service.");
    const paragraphs = Array.isArray(row.body) ? row.body.map((part) => paragraph(part, 1500)).filter(Boolean) : [];
    if (paragraphs.length === 0) throw new SiteInputError(`Enter a description for ${title}.`);
    if (paragraphs.length > 6) throw new SiteInputError(`Keep ${title} to six paragraphs.`);
    return {
      id,
      title,
      summary: text(row.summary, 240),
      body: paragraphs,
      image: isPhoto(row.image) ? row.image : "serviceGeneral",
      hidden: flag(row.hidden, false),
    };
  });

  if (!Array.isArray(body.team)) throw new SiteInputError("The team list is missing.");
  if (body.team.length > 20) throw new SiteInputError("Keep the team list to 20.");
  const teamIds = new Set<string>();
  const team: TeamMember[] = body.team.map((item, index) => {
    const row = record(item, "A team member is not valid.");
    let id = idOf(row.id, `person-${index + 1}`);
    while (teamIds.has(id)) id = `${id}-${index + 1}`;
    teamIds.add(id);
    const person = text(row.name, 120);
    if (!person) throw new SiteInputError("Enter a name for each team member.");
    return {
      id,
      name: person,
      qualifications: text(row.qualifications, 240),
      bio: paragraph(row.bio, 1500),
      hidden: flag(row.hidden, false),
    };
  });

  if (!Array.isArray(body.faqs)) throw new SiteInputError("The questions are missing.");
  if (body.faqs.length > 20) throw new SiteInputError("Keep the questions to 20.");
  const faqIds = new Set<string>();
  const faqs: FaqItem[] = body.faqs.map((item, index) => {
    const row = record(item, "A question is not valid.");
    let id = idOf(row.id, `question-${index + 1}`);
    while (faqIds.has(id)) id = `${id}-${index + 1}`;
    faqIds.add(id);
    const question = text(row.question, 200);
    const answer = paragraph(row.answer, 1500);
    if (!question || !answer) throw new SiteInputError("Each question needs an answer.");
    return { id, question, answer, hidden: flag(row.hidden, false) };
  });

  if (!Array.isArray(body.gallery)) throw new SiteInputError("The gallery is missing.");
  if (body.gallery.length < 1 || body.gallery.length > 6) throw new SiteInputError("Keep between one and six gallery pictures.");
  const gallery = body.gallery.map((item) => {
    const row = record(item, "A gallery picture is not valid.");
    return {
      image: isPhoto(row.image) ? row.image : "clinicInterior",
      caption: text(row.caption, 160, "Photograph"),
    };
  });

  const philosophy = Array.isArray(aboutIn.philosophy)
    ? aboutIn.philosophy.map((item) => paragraph(item, 1200)).filter(Boolean).slice(0, 6)
    : base.about.philosophy;
  if (philosophy.length === 0) throw new SiteInputError("Enter at least one paragraph about care.");
  const privacyParagraphs = Array.isArray(privacyIn.paragraphs)
    ? privacyIn.paragraphs.map((item) => paragraph(item, 1500)).filter(Boolean).slice(0, 12)
    : base.privacy.paragraphs;
  if (privacyParagraphs.length === 0) throw new SiteInputError("Enter the privacy notice.");

  const hours = hoursFrom(body.hours);
  const seo = (key: keyof SiteDocument["seo"]): SiteDocument["seo"][typeof key] => {
    const row = record(seoIn[key], "A page description is missing.");
    const title = text(row.title, 120);
    const description = text(row.description, 300);
    if (!title || !description) throw new SiteInputError("Each page needs a title and a search description.");
    return { title, description };
  };

  const alts: Record<string, string> = { ...base.alts };
  for (const key of [...PHOTO_KEYS, "logo"]) {
    alts[key] = text(altsIn[key], 300, alts[key] ?? "");
  }

  const headline = text(hero.headline, 160);
  if (!headline) throw new SiteInputError("Enter the homepage headline.");

  const next: SiteDocument = {
    clinic: {
      name,
      line1: text(clinicIn.line1, 120, base.clinic.line1),
      line2: text(clinicIn.line2, 160, base.clinic.line2),
      city: text(clinicIn.city, 80, base.clinic.city),
      region: text(clinicIn.region, 80, base.clinic.region),
      postalCode: text(clinicIn.postalCode, 16, base.clinic.postalCode),
      country: text(clinicIn.country, 80, base.clinic.country),
      countryCode: text(clinicIn.countryCode, 2, base.clinic.countryCode).toUpperCase() || base.clinic.countryCode,
      phoneDisplay,
      phoneTel: phoneTel(clinicIn.phoneTel, base.clinic.phoneTel),
      email,
      mapUrl: httpsUrl(clinicIn.mapUrl, base.clinic.mapUrl),
      latitude,
      longitude,
      facebookUrl: httpsUrl(clinicIn.facebookUrl, base.clinic.facebookUrl),
      facebookVisible: flag(clinicIn.facebookVisible, true),
      instagramUrl: httpsUrl(clinicIn.instagramUrl, base.clinic.instagramUrl),
      instagramVisible: flag(clinicIn.instagramVisible, true),
      parkingNote: paragraph(clinicIn.parkingNote, 400, base.clinic.parkingNote),
    },
    hoursNote: paragraph(body.hoursNote, 400, base.hoursNote),
    hours,
    bookingOpen: flag(body.bookingOpen, true),
    bookingLede: paragraph(body.bookingLede, 400, base.bookingLede),
    bookingClosedTitle: text(body.bookingClosedTitle, 80, base.bookingClosedTitle),
    bookingClosedBody: paragraph(body.bookingClosedBody, 400, base.bookingClosedBody),
    reasons,
    servicesPage: {
      eyebrow: text(servicesPage.eyebrow, 40, base.servicesPage.eyebrow),
      headline: text(servicesPage.headline, 120, base.servicesPage.headline),
      lede: paragraph(servicesPage.lede, 500, base.servicesPage.lede),
      note: paragraph(servicesPage.note, 400, base.servicesPage.note),
      enquire: text(servicesPage.enquire, 40, base.servicesPage.enquire),
      book: text(servicesPage.book, 40, base.servicesPage.book),
    },
    services,
    home: {
      hero: {
        eyebrow: text(hero.eyebrow, 40, base.home.hero.eyebrow),
        headline,
        supporting: text(hero.supporting, 240, base.home.hero.supporting),
        originalHeadline: text(hero.originalHeadline, 200, base.home.hero.originalHeadline),
        primaryCta: text(hero.primaryCta, 40, base.home.hero.primaryCta),
        secondaryCta: text(hero.secondaryCta, 40, base.home.hero.secondaryCta),
      },
      introduction: {
        eyebrow: text(introduction.eyebrow, 40, base.home.introduction.eyebrow),
        headline: text(introduction.headline, 160, base.home.introduction.headline),
        body: paragraph(introduction.body, 1200, base.home.introduction.body),
      },
      services: {
        eyebrow: text(homeServices.eyebrow, 40, base.home.services.eyebrow),
        headline: text(homeServices.headline, 160, base.home.services.headline),
        intro: paragraph(homeServices.intro, 500, base.home.services.intro),
      },
      why: {
        eyebrow: text(why.eyebrow, 40, base.home.why.eyebrow),
        headline: text(why.headline, 160, base.home.why.headline),
        pillars: pieces(why.pillars, 8, "homepage points"),
      },
      about: {
        eyebrow: text(homeAbout.eyebrow, 40, base.home.about.eyebrow),
        headline: text(homeAbout.headline, 160, base.home.about.headline),
        body: paragraph(homeAbout.body, 1200, base.home.about.body),
        cta: text(homeAbout.cta, 40, base.home.about.cta),
      },
      journey: {
        eyebrow: text(journey.eyebrow, 40, base.home.journey.eyebrow),
        headline: text(journey.headline, 160, base.home.journey.headline),
        note: paragraph(journey.note, 300, base.home.journey.note),
        steps: pieces(journey.steps, 8, "visit steps"),
      },
      location: {
        eyebrow: text(location.eyebrow, 40, base.home.location.eyebrow),
        headline: text(location.headline, 160, base.home.location.headline),
        cta: text(location.cta, 40, base.home.location.cta),
        directions: text(location.directions, 40, base.home.location.directions),
      },
      closing: {
        eyebrow: text(closing.eyebrow, 40, base.home.closing.eyebrow),
        headline: text(closing.headline, 160, base.home.closing.headline),
        body: paragraph(closing.body, 500, base.home.closing.body),
        cta: text(closing.cta, 40, base.home.closing.cta),
      },
    },
    about: {
      eyebrow: text(aboutIn.eyebrow, 40, base.about.eyebrow),
      headline: text(aboutIn.headline, 160, base.about.headline),
      lede: paragraph(aboutIn.lede, 500, base.about.lede),
      philosophyTitle: text(aboutIn.philosophyTitle, 120, base.about.philosophyTitle),
      philosophy,
      environmentTitle: text(aboutIn.environmentTitle, 120, base.about.environmentTitle),
      environmentBody: paragraph(aboutIn.environmentBody, 800, base.about.environmentBody),
      teamTitle: text(aboutIn.teamTitle, 120, base.about.teamTitle),
      teamBody: paragraph(aboutIn.teamBody, 800, base.about.teamBody),
      teamEmpty: text(aboutIn.teamEmpty, 160, base.about.teamEmpty),
      ctaTitle: text(aboutIn.ctaTitle, 120, base.about.ctaTitle),
      ctaBody: paragraph(aboutIn.ctaBody, 400, base.about.ctaBody),
    },
    team,
    gallery,
    contact: {
      eyebrow: text(contactIn.eyebrow, 40, base.contact.eyebrow),
      headline: text(contactIn.headline, 120, base.contact.headline),
      lede: paragraph(contactIn.lede, 500, base.contact.lede),
      formTitle: text(contactIn.formTitle, 80, base.contact.formTitle),
      formNote: paragraph(contactIn.formNote, 400, base.contact.formNote),
      faqTitle: text(contactIn.faqTitle, 80, base.contact.faqTitle),
    },
    faqs,
    privacy: {
      eyebrow: text(privacyIn.eyebrow, 40, base.privacy.eyebrow),
      headline: text(privacyIn.headline, 160, base.privacy.headline),
      paragraphs: privacyParagraphs,
    },
    footerBlurb: paragraph(body.footerBlurb, 400, base.footerBlurb),
    seo: {
      home: seo("home"),
      services: seo("services"),
      about: seo("about"),
      contact: seo("contact"),
      book: seo("book"),
      privacy: seo("privacy"),
    },
    alts,
  };

  if (updateHoursFaq) {
    const sentence = hoursSentence(next.hours);
    const hoursFaq = next.faqs.find((item) => item.id === "hours");
    if (hoursFaq) hoursFaq.answer = sentence;
    else next.faqs.push({ id: "hours", question: "What are the opening hours?", answer: sentence, hidden: false });
  }
  return next;
}

type ContentRow = { document: SiteDocument | string };

function parseDocument(value: SiteDocument | string | undefined): SiteDocument | null {
  if (!value) return null;
  const parsed = typeof value === "string" ? (JSON.parse(value) as unknown) : value;
  try {
    return sanitizeDocument(parsed, false);
  } catch {
    return null;
  }
}

async function clinicHours(query: Sql = sql): Promise<DayHours[] | null> {
  try {
    const present = await query<{ rel: string | null }>("select to_regclass('public.clinic_hours') as rel");
    if (!present[0]?.rel) return null;
    const rows = await query<{ weekday: number | string; opens: string | null; closes: string | null; closed: boolean | string }>(
      "select weekday, opens, closes, closed from clinic_hours order by weekday asc",
    );
    if (rows.length === 0) return null;
    const byDay = new Map(rows.map((row) => [Number(row.weekday), row]));
    return DAY_NAMES.map((_, weekday) => {
      const row = byDay.get(weekday);
      const closed = !row || row.closed === true || row.closed === "t" || row.closed === "true";
      const opens = row?.opens?.slice(0, 5) || "09:00";
      const closes = row?.closes?.slice(0, 5) || "17:00";
      if (closed || !/^\d{2}:\d{2}$/.test(opens) || !/^\d{2}:\d{2}$/.test(closes)) {
        return { weekday, opens: "09:00", closes: "17:00", closed: true };
      }
      return { weekday, opens, closes, closed: false };
    });
  } catch {
    return null;
  }
}

async function writeClinicHours(query: Sql, hours: DayHours[]): Promise<void> {
  const present = await query<{ rel: string | null }>("select to_regclass('public.clinic_hours') as rel");
  if (!present[0]?.rel) return;
  for (const day of hours) {
    await query(
      `insert into clinic_hours (weekday, opens, closes, closed)
       values ($1, $2, $3, $4)
       on conflict (weekday) do update
       set opens = excluded.opens, closes = excluded.closes, closed = excluded.closed`,
      [day.weekday, day.closed ? null : day.opens, day.closed ? null : day.closes, day.closed],
    );
  }
}

export async function readDocument(): Promise<{ document: SiteDocument; hoursShared: boolean }> {
  const rows = await sql<ContentRow>("select document from website_content where id = 1");
  const stored = parseDocument(rows[0]?.document) ?? defaultDocument();
  if (!rows[0]) {
    await sql(
      "insert into website_content (id, document) values (1, $1::jsonb) on conflict (id) do nothing",
      [JSON.stringify(stored)],
    );
  }
  const shared = await clinicHours();
  if (shared) stored.hours = shared;
  return { document: stored, hoursShared: shared !== null };
}

export async function mediaCatalog(): Promise<{ keys: string[]; videos: string[] }> {
  const rows = await sql<{ key: string; content_type: string }>("select key, content_type from website_media order by key asc");
  return {
    keys: rows.map((row) => row.key),
    videos: rows.filter((row) => row.content_type.startsWith("video/")).map((row) => row.key),
  };
}

export async function mediaKeys(): Promise<string[]> {
  return (await mediaCatalog()).keys;
}

export async function loadEditor(): Promise<{
  document: SiteDocument;
  hoursShared: boolean;
  photos: string[];
  videos: string[];
}> {
  const [{ document, hoursShared }, catalog] = await Promise.all([readDocument(), mediaCatalog()]);
  return { document, hoursShared, photos: catalog.keys, videos: catalog.videos };
}

export async function saveDocument(input: unknown, updateHoursFaq: boolean): Promise<SiteDocument> {
  const document = sanitizeDocument(input, updateHoursFaq);
  await transaction(async (query) => {
    await query(
      `insert into website_content (id, document, updated_at)
       values (1, $1::jsonb, now())
       on conflict (id) do update set document = excluded.document, updated_at = now()`,
      [JSON.stringify(document)],
    );
    await writeClinicHours(query, document.hours);
  });
  return document;
}

const IMAGE_TYPES = new Map<string, string>([
  ["image/jpeg", "image/jpeg"],
  ["image/png", "image/png"],
  ["image/webp", "image/webp"],
]);

export const VIDEO_BYTES = 25_000_000;
export const PHOTO_BYTES = 6_000_000;

export function sniffImage(bytes: Uint8Array): string | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

export function sniffVideo(bytes: Uint8Array): string | null {
  if (bytes.length >= 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return "video/webm";
  const head = bytes.subarray(0, Math.min(bytes.length, 64));
  for (let index = 0; index + 4 <= head.length; index += 1) {
    if (head[index] === 0x66 && head[index + 1] === 0x74 && head[index + 2] === 0x79 && head[index + 3] === 0x70) return "video/mp4";
  }
  return null;
}

function filmKey(key: string): boolean {
  return (FILM_KEYS as readonly string[]).includes(key);
}

export function mediaKeyAllowed(key: string): boolean {
  if ((PHOTO_KEYS as readonly string[]).includes(key) || key === "logo") return true;
  return /^team-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key);
}

export async function saveMedia(key: string, bytes: Uint8Array, claimedType: string): Promise<{ video: boolean }> {
  if (!mediaKeyAllowed(key)) throw new SiteInputError("That file does not belong to a frame on the site.");
  const image = sniffImage(bytes);
  const video = filmKey(key) ? sniffVideo(bytes) : null;
  const sniffed = image ?? video;
  if (!sniffed) {
    throw new SiteInputError(filmKey(key) ? "Use a JPEG, PNG, WebP, MP4, MOV, or WebM file." : "Use a JPEG, PNG, or WebP photograph.");
  }
  const limit = video ? VIDEO_BYTES : PHOTO_BYTES;
  if (bytes.byteLength > limit) {
    throw new SiteInputError(video ? "Use a video under 25 MB. An MP4 is the reliable choice." : "Use a photograph under 6 MB.");
  }
  const claimedImage = IMAGE_TYPES.get(claimedType);
  const claimedVideo = claimedType === "video/mp4" || claimedType === "video/quicktime" || claimedType === "video/webm";
  if (image && claimedVideo) throw new SiteInputError("That file is a photograph, not a video.");
  if (video && claimedImage) throw new SiteInputError("That file is a video, not a photograph.");
  if (image && claimedImage && claimedImage !== image) throw new SiteInputError("Use a JPEG, PNG, or WebP photograph.");
  await sql(
    `insert into website_media (key, content_type, bytes, updated_at)
     values ($1, $2, $3, now())
     on conflict (key) do update set content_type = excluded.content_type, bytes = excluded.bytes, updated_at = now()`,
    [key, sniffed, Buffer.from(bytes)],
  );
  return { video: Boolean(video) };
}

export async function deleteMedia(key: string): Promise<void> {
  if (!mediaKeyAllowed(key)) throw new SiteInputError("That photograph does not belong to a frame on the site.");
  await sql("delete from website_media where key = $1", [key]);
}

export async function readMedia(key: string): Promise<{ type: string; bytes: Uint8Array } | null> {
  if (!mediaKeyAllowed(key)) return null;
  const rows = await sql<{ content_type: string; bytes: Uint8Array | Buffer | string }>(
    "select content_type, bytes from website_media where key = $1",
    [key],
  );
  const row = rows[0];
  if (!row) return null;
  return { type: row.content_type, bytes: asBytes(row.bytes) };
}

function asBytes(value: Uint8Array | Buffer | string): Uint8Array {
  if (typeof value === "string") {
    const hex = value.startsWith("\\x") ? value.slice(2) : value;
    return Buffer.from(hex, value.startsWith("\\x") ? "hex" : "base64");
  }
  return value;
}
