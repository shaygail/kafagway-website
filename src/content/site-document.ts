import { assets as stock, type Asset, type AssetKey } from "@/content/assets";
import { clinic } from "@/content/clinic";
import {
  aboutCopy,
  contactCopy,
  faqs as stockFaqs,
  gallery as stockGallery,
  homeCopy,
  privacyCopy,
  servicesPageCopy,
  team as stockTeam,
} from "@/content/copy";
import { services as stockServices } from "@/content/services";

export const REASON_IDS = ["Consultation", "New Patient Exam", "Prophylaxis", "Follow-up", "Recall"] as const;
export type ReasonId = (typeof REASON_IDS)[number];

export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

export const PHOTO_KEYS = [
  "heroDental",
  "clinicInterior",
  "clinicTeam",
  "aboutClinic",
  "serviceGeneral",
  "serviceRestorative",
  "serviceImplant",
  "serviceCosmetic",
  "patientExperience",
  "closingVisit",
] as const;
export type PhotoKey = (typeof PHOTO_KEYS)[number];

export const PHOTO_LABELS: Record<PhotoKey, string> = {
  heroDental: "Home portrait",
  clinicInterior: "Clinic interior",
  clinicTeam: "Team",
  aboutClinic: "About",
  serviceGeneral: "Consultation",
  serviceRestorative: "Restorative care",
  serviceImplant: "Root canal",
  serviceCosmetic: "Dentures and bridges",
  patientExperience: "A visit",
  closingVisit: "Appointments",
};

/** Frames that can hold a photograph or a video. Other frames stay photographs. */
export const FILM_KEYS = ["heroDental", "closingVisit"] as const;

export type DayHours = {
  weekday: number;
  opens: string;
  closes: string;
  closed: boolean;
};

export type ReasonItem = {
  id: ReasonId;
  title: string;
  detail: string;
  hidden: boolean;
};

export type ServiceItem = {
  id: string;
  title: string;
  summary: string;
  body: string[];
  image: PhotoKey;
  hidden: boolean;
};

export type Piece = {
  id: string;
  title: string;
  body: string;
  hidden: boolean;
};

export type TeamMember = {
  id: string;
  name: string;
  qualifications: string;
  bio: string;
  hidden: boolean;
};

export type FaqItem = {
  id: string;
  question: string;
  answer: string;
  hidden: boolean;
};

export type SeoEntry = { title: string; description: string };

export type SiteDocument = {
  clinic: {
    name: string;
    line1: string;
    line2: string;
    city: string;
    region: string;
    postalCode: string;
    country: string;
    countryCode: string;
    phoneDisplay: string;
    phoneTel: string;
    email: string;
    mapUrl: string;
    latitude: number;
    longitude: number;
    facebookUrl: string;
    facebookVisible: boolean;
    instagramUrl: string;
    instagramVisible: boolean;
    parkingNote: string;
  };
  hoursNote: string;
  hours: DayHours[];
  bookingOpen: boolean;
  bookingLede: string;
  bookingClosedTitle: string;
  bookingClosedBody: string;
  reasons: ReasonItem[];
  servicesPage: {
    eyebrow: string;
    headline: string;
    lede: string;
    note: string;
    enquire: string;
    book: string;
  };
  services: ServiceItem[];
  home: {
    hero: {
      eyebrow: string;
      headline: string;
      supporting: string;
      originalHeadline: string;
      primaryCta: string;
      secondaryCta: string;
    };
    introduction: { eyebrow: string; headline: string; body: string };
    services: { eyebrow: string; headline: string; intro: string };
    why: { eyebrow: string; headline: string; pillars: Piece[] };
    about: { eyebrow: string; headline: string; body: string; cta: string };
    journey: { eyebrow: string; headline: string; note: string; steps: Piece[] };
    location: { eyebrow: string; headline: string; cta: string; directions: string };
    closing: { eyebrow: string; headline: string; body: string; cta: string };
  };
  about: {
    eyebrow: string;
    headline: string;
    lede: string;
    philosophyTitle: string;
    philosophy: string[];
    environmentTitle: string;
    environmentBody: string;
    teamTitle: string;
    teamBody: string;
    teamEmpty: string;
    ctaTitle: string;
    ctaBody: string;
  };
  team: TeamMember[];
  gallery: { image: PhotoKey; caption: string }[];
  contact: {
    eyebrow: string;
    headline: string;
    lede: string;
    formTitle: string;
    formNote: string;
    faqTitle: string;
  };
  faqs: FaqItem[];
  privacy: { eyebrow: string; headline: string; paragraphs: string[] };
  footerBlurb: string;
  seo: {
    home: SeoEntry;
    services: SeoEntry;
    about: SeoEntry;
    contact: SeoEntry;
    book: SeoEntry;
    privacy: SeoEntry;
  };
  alts: Record<string, string>;
};

export type HourEntry = {
  label: string;
  hours: string;
  days: string[];
  opens: string;
  closes: string;
};

export type PublicSite = {
  clinic: {
    name: string;
    address: {
      line1: string;
      line2: string;
      city: string;
      region: string;
      postalCode: string;
      country: string;
      countryCode: string;
    };
    phone: { display: string; tel: string };
    email: string;
    facebook: { url: string; visible: boolean };
    instagram: { url: string; visible: boolean };
    mapUrl: string;
    geo: { latitude: number; longitude: number };
    hours: { note: string; entries: HourEntry[] };
    parkingNote: string;
    schedulerUrl: string;
  };
  booking: { open: boolean; lede: string; closedTitle: string; closedBody: string };
  reasons: { id: ReasonId; title: string; detail: string }[];
  servicesPage: SiteDocument["servicesPage"];
  services: {
    id: string;
    number: string;
    title: string;
    summary: string;
    body: string[];
    image: PhotoKey;
  }[];
  home: {
    hero: SiteDocument["home"]["hero"];
    introduction: SiteDocument["home"]["introduction"];
    services: SiteDocument["home"]["services"];
    why: { eyebrow: string; headline: string; pillars: { number: string; title: string; body: string }[] };
    about: SiteDocument["home"]["about"];
    journey: {
      eyebrow: string;
      headline: string;
      note: string;
      steps: { number: string; title: string; body: string }[];
    };
    location: SiteDocument["home"]["location"];
    closing: SiteDocument["home"]["closing"];
  };
  about: SiteDocument["about"];
  team: {
    id: string;
    name: string;
    qualifications: string;
    bio: string;
    portrait: string | null;
  }[];
  gallery: SiteDocument["gallery"];
  contact: SiteDocument["contact"];
  faqs: { question: string; answer: string }[];
  privacy: SiteDocument["privacy"];
  footerBlurb: string;
  seo: SiteDocument["seo"];
  assets: Record<AssetKey, Asset>;
};

const WEEKDAY_HOURS: DayHours[] = DAY_NAMES.map((_, weekday) => ({
  weekday,
  opens: weekday === 6 ? "09:00" : "09:00",
  closes: weekday === 6 ? "16:00" : "17:00",
  closed: false,
}));

function numbered(items: readonly { title: string; body: string }[], ids: string[]): Piece[] {
  return items.map((item, index) => ({
    id: ids[index] ?? `piece-${index + 1}`,
    title: item.title,
    body: item.body,
    hidden: false,
  }));
}

export function defaultDocument(): SiteDocument {
  const alts: Record<string, string> = {};
  for (const key of Object.keys(stock) as AssetKey[]) alts[key] = stock[key].alt;
  return {
    clinic: {
      name: clinic.name,
      line1: clinic.address.line1,
      line2: clinic.address.line2,
      city: clinic.address.city,
      region: clinic.address.region,
      postalCode: clinic.address.postalCode,
      country: clinic.address.country,
      countryCode: clinic.address.countryCode,
      phoneDisplay: clinic.phone.display,
      phoneTel: clinic.phone.tel,
      email: clinic.email,
      mapUrl: clinic.mapUrl,
      latitude: clinic.geo.latitude,
      longitude: clinic.geo.longitude,
      facebookUrl: clinic.facebook.url,
      facebookVisible: true,
      instagramUrl: clinic.instagram.url,
      instagramVisible: true,
      parkingNote: clinic.parkingNote,
    },
    hoursNote: clinic.hours.note,
    hours: WEEKDAY_HOURS,
    bookingOpen: true,
    bookingLede:
      "Choose a reason and an open time. The visit is saved on the clinic schedule straight away. Times are Philippine time, and each visit is 30 minutes.",
    bookingClosedTitle: "Call the clinic",
    bookingClosedBody: "Online booking is paused. Call the clinic and they will find a time.",
    reasons: [
      { id: "Consultation", title: "Consultation", detail: "Talk through a concern", hidden: false },
      { id: "New Patient Exam", title: "New patient exam", detail: "First visit at the clinic", hidden: false },
      { id: "Prophylaxis", title: "Cleaning", detail: "Oral prophylaxis", hidden: false },
      { id: "Follow-up", title: "Follow-up", detail: "After a recent visit", hidden: false },
      { id: "Recall", title: "Recall", detail: "Routine check", hidden: false },
    ],
    servicesPage: { ...servicesPageCopy },
    services: stockServices.map((service) => ({
      id: service.id,
      title: service.title,
      summary: service.summary,
      body: [...service.body],
      image: service.image as PhotoKey,
      hidden: false,
    })),
    home: {
      hero: { ...homeCopy.hero },
      introduction: { ...homeCopy.introduction },
      services: { ...homeCopy.services },
      why: {
        ...homeCopy.why,
        pillars: numbered(homeCopy.why.pillars, ["personalised", "accessible", "beyond"]),
      },
      about: { ...homeCopy.about },
      journey: {
        eyebrow: homeCopy.journey.eyebrow,
        headline: homeCopy.journey.headline,
        note: homeCopy.journey.note,
        steps: numbered(homeCopy.journey.steps, ["get-in-touch", "discuss", "care"]),
      },
      location: { ...homeCopy.location },
      closing: { ...homeCopy.closing },
    },
    about: {
      eyebrow: aboutCopy.eyebrow,
      headline: aboutCopy.headline,
      lede: aboutCopy.lede,
      philosophyTitle: aboutCopy.philosophyTitle,
      philosophy: [...aboutCopy.philosophy],
      environmentTitle: aboutCopy.environmentTitle,
      environmentBody: aboutCopy.environmentBody,
      teamTitle: aboutCopy.teamTitle,
      teamBody: aboutCopy.teamBody,
      teamEmpty: aboutCopy.teamEmpty,
      ctaTitle: aboutCopy.ctaTitle,
      ctaBody: aboutCopy.ctaBody,
    },
    team: stockTeam.map((person, index) => ({
      id: ["joshua-bantic", "jennifer-diaz", "caren-bugtong"][index] ?? `person-${index + 1}`,
      name: person.name,
      qualifications: person.qualifications,
      bio: person.bio,
      hidden: false,
    })),
    gallery: stockGallery.map((item) => ({ image: item.image as PhotoKey, caption: item.caption })),
    contact: { ...contactCopy, faqTitle: "Practical questions" },
    faqs: [
      { id: "appointment", question: stockFaqs[0].question, answer: stockFaqs[0].answer, hidden: false },
      { id: "address", question: stockFaqs[1].question, answer: stockFaqs[1].answer, hidden: false },
      { id: "fees", question: stockFaqs[2].question, answer: stockFaqs[2].answer, hidden: false },
      { id: "hours", question: stockFaqs[3].question, answer: stockFaqs[3].answer, hidden: false },
    ],
    privacy: {
      eyebrow: privacyCopy.eyebrow,
      headline: privacyCopy.headline,
      paragraphs: [...privacyCopy.paragraphs],
    },
    footerBlurb:
      "Personalised dental care in Baguio City. Appointments are booked on the clinic schedule, or by calling the clinic.",
    seo: {
      home: {
        title: "Kafagway Dental Center · Baguio City",
        description:
          "Personalised dental care at Kafagway Dental Center in Baguio City. Individual treatment plans, approachable fees, and appointments on the clinic schedule or by phone.",
      },
      services: {
        title: "Services",
        description:
          "Treatments published by Kafagway Dental Center: consultation, preventive care, restorative and cosmetic dentistry, root canal treatment, oral surgery, dentures, bridges, and orthodontics.",
      },
      about: {
        title: "About",
        description:
          "Kafagway Dental Center is a dental clinic on Kisad Road in Baguio City. Care is planned around the patient, with an aim to keep treatment approachable.",
      },
      contact: {
        title: "Contact",
        description:
          "Call, email, or visit Kafagway Dental Center on Kisad Road in Baguio City. Hours are listed as published on the current clinic website.",
      },
      book: {
        title: "Book a visit",
        description:
          "Book a visit at Kafagway Dental Center on the clinic schedule, or call the clinic. A confirmed visit is saved on that schedule.",
      },
      privacy: {
        title: "Privacy",
        description:
          "Placeholder privacy notice for the Kafagway Dental Center website. A full policy is pending the clinic’s review.",
      },
    },
    alts,
  };
}

export function schedulerUrl(): string {
  return process.env.NEXT_PUBLIC_BOOKING_URL || "https://kafagway-px.vercel.app/book";
}

export function addressLines(site: PublicSite["clinic"]): string[] {
  return [
    site.address.line1,
    site.address.line2,
    `${site.address.city}, ${site.address.region} ${site.address.postalCode}`,
  ];
}

function clockLabel(value: string): string {
  const [hours, minutes] = value.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return value;
  const period = hours >= 12 ? "pm" : "am";
  const hour = hours % 12 || 12;
  return `${hour}:${String(minutes).padStart(2, "0")} ${period}`;
}

export function hourEntries(days: DayHours[]): HourEntry[] {
  const rows = [...days].sort((left, right) => left.weekday - right.weekday);
  const groups: (HourEntry & { last: number })[] = [];
  for (const day of rows) {
    const name = DAY_NAMES[day.weekday] ?? "Day";
    const hours = day.closed ? "Closed" : `${clockLabel(day.opens)} – ${clockLabel(day.closes)}`;
    const opens = day.closed ? "" : day.opens;
    const closes = day.closed ? "" : day.closes;
    const last = groups.at(-1);
    if (last && last.hours === hours && last.last === day.weekday - 1) {
      last.days.push(name);
      last.last = day.weekday;
      last.label = `${last.days[0]} – ${name}`;
      continue;
    }
    groups.push({ label: name, hours, days: [name], opens, closes, last: day.weekday });
  }
  return groups.map(({ label, hours, days, opens, closes }) => ({ label, hours, days, opens, closes }));
}

export function hoursSentence(days: DayHours[]): string {
  const entries = hourEntries(days);
  const listed = entries.map((entry) => `${entry.label}, ${entry.hours}`).join("; ");
  return `The clinic lists ${listed}. Confirm the hours when you book.`;
}

function pad(index: number): string {
  return String(index + 1).padStart(2, "0");
}

export function toPublic(doc: SiteDocument, uploaded: ReadonlySet<string>, videos: ReadonlySet<string> = new Set()): PublicSite {
  const visible = <T extends { hidden: boolean }>(items: T[]) => items.filter((item) => !item.hidden);
  const assets = {} as Record<AssetKey, Asset>;
  for (const key of Object.keys(stock) as AssetKey[]) {
    const base: Asset = stock[key];
    const saved = doc.alts[key];
    // A description saved while the frame was a placeholder does not describe the real picture.
    const stale = !base.placeholder && !uploaded.has(key) && saved?.startsWith("Placeholder");
    const alt = saved && !stale ? saved : base.alt;
    assets[key] = uploaded.has(key)
      ? { src: `/media/${key}`, alt, width: base.width, height: base.height, placeholder: false, video: videos.has(key) }
      : { ...base, alt, video: base.video ?? false };
  }
  const services = visible(doc.services).map((service, index) => ({
    id: service.id,
    number: pad(index),
    title: service.title,
    summary: service.summary,
    body: service.body,
    image: service.image,
  }));
  return {
    clinic: {
      name: doc.clinic.name,
      address: {
        line1: doc.clinic.line1,
        line2: doc.clinic.line2,
        city: doc.clinic.city,
        region: doc.clinic.region,
        postalCode: doc.clinic.postalCode,
        country: doc.clinic.country,
        countryCode: doc.clinic.countryCode,
      },
      phone: { display: doc.clinic.phoneDisplay, tel: doc.clinic.phoneTel },
      email: doc.clinic.email,
      facebook: { url: doc.clinic.facebookUrl, visible: doc.clinic.facebookVisible },
      instagram: { url: doc.clinic.instagramUrl, visible: doc.clinic.instagramVisible },
      mapUrl: doc.clinic.mapUrl,
      geo: { latitude: doc.clinic.latitude, longitude: doc.clinic.longitude },
      hours: { note: doc.hoursNote, entries: hourEntries(doc.hours) },
      parkingNote: doc.clinic.parkingNote,
      schedulerUrl: schedulerUrl(),
    },
    booking: {
      open: doc.bookingOpen,
      lede: doc.bookingLede,
      closedTitle: doc.bookingClosedTitle,
      closedBody: doc.bookingClosedBody,
    },
    reasons: visible(doc.reasons).map(({ id, title, detail }) => ({ id, title, detail })),
    servicesPage: doc.servicesPage,
    services,
    home: {
      hero: doc.home.hero,
      introduction: doc.home.introduction,
      services: doc.home.services,
      why: {
        eyebrow: doc.home.why.eyebrow,
        headline: doc.home.why.headline,
        pillars: visible(doc.home.why.pillars).map((item, index) => ({
          number: pad(index),
          title: item.title,
          body: item.body,
        })),
      },
      about: doc.home.about,
      journey: {
        eyebrow: doc.home.journey.eyebrow,
        headline: doc.home.journey.headline,
        note: doc.home.journey.note,
        steps: visible(doc.home.journey.steps).map((item, index) => ({
          number: pad(index),
          title: item.title,
          body: item.body,
        })),
      },
      location: doc.home.location,
      closing: doc.home.closing,
    },
    about: doc.about,
    team: visible(doc.team).map((person) => ({
      id: person.id,
      name: person.name,
      qualifications: person.qualifications,
      bio: person.bio,
      portrait: uploaded.has(`team-${person.id}`) ? `team-${person.id}` : null,
    })),
    gallery: doc.gallery,
    contact: doc.contact,
    faqs: visible(doc.faqs).map(({ question, answer }) => ({ question, answer })),
    privacy: doc.privacy,
    footerBlurb: doc.footerBlurb,
    seo: doc.seo,
    assets,
  };
}
