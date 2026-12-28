"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  DAY_NAMES,
  FILM_KEYS,
  PHOTO_KEYS,
  PHOTO_LABELS,
  type PhotoKey,
  type Piece,
  type SiteDocument,
} from "@/content/site-document";

const sections = [
  ["home", "Homepage", "The first page, from the large headline down to “Your next smile starts here.”"],
  ["booking", "Booking page", "The page where a patient picks a reason and a time."],
  ["services", "Services page", "The list of treatments."],
  ["about", "About page", "The clinic story, the pictures, and the dentists."],
  ["contact", "Contact page", "The phone, the form, and the questions."],
  ["clinic", "Name, phone, and address", "Shown on every page, including the map and social links."],
  ["hours", "Opening hours", "Printed on the site, and the times patients can book."],
  ["photos", "All pictures", "Every photograph and video, named by where it appears."],
  ["other", "Footer, privacy, and Google", "The line at the bottom, the privacy page, and what Google shows."],
] as const;

const picturePlaces: Record<string, string> = {
  logo: "The mark in the top corner of every page",
  heroDental: "Homepage, the video behind the first headline",
  closingVisit: "Homepage, beside “Your next smile starts here.”",
  aboutClinic: "Homepage, beside the short note about the clinic",
  clinicInterior: "Homepage, beside the address",
  patientExperience: "Homepage, beside the visit steps",
  serviceGeneral: "Services, the consultation picture",
  serviceRestorative: "Services, restorative care",
  serviceImplant: "Services, root canal",
  serviceCosmetic: "Services, dentures and bridges",
  clinicTeam: "A spare team picture",
};

type Section = (typeof sections)[number][0];

function nid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

function move<T>(list: T[], index: number, direction: -1 | 1): T[] {
  const next = index + direction;
  if (next < 0 || next >= list.length) return list;
  const copy = list.slice();
  const [item] = copy.splice(index, 1);
  copy.splice(next, 0, item);
  return copy;
}

function Field({
  label,
  value,
  onChange,
  area = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  area?: boolean;
}) {
  const className = "mt-1 w-full border border-ink/15 bg-paper px-3 py-2 text-base outline-none focus-visible:border-ink";
  return (
    <label className="block text-sm">
      <span className="text-brown">{label}</span>
      {area ? (
        <textarea className={`${className} min-h-28`} value={value} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input className={`${className} h-11`} value={value} onChange={(event) => onChange(event.target.value)} />
      )}
    </label>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex min-h-11 items-center gap-3 text-sm">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      {label}
    </label>
  );
}

function RowActions({
  index,
  length,
  hidden,
  onMove,
  onHide,
  onRemove,
}: {
  index: number;
  length: number;
  hidden: boolean;
  onMove: (direction: -1 | 1) => void;
  onHide: (hidden: boolean) => void;
  onRemove?: () => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className="h-10 border border-ink/15 px-3 text-sm" disabled={index === 0} onClick={() => onMove(-1)}>
        Up
      </button>
      <button type="button" className="h-10 border border-ink/15 px-3 text-sm" disabled={index === length - 1} onClick={() => onMove(1)}>
        Down
      </button>
      <button type="button" className="h-10 border border-ink/15 px-3 text-sm" onClick={() => onHide(!hidden)}>
        {hidden ? "Show on the website" : "Hide on the website"}
      </button>
      {onRemove ? (
        <button type="button" className="h-10 border border-ink/15 px-3 text-sm" onClick={onRemove}>
          Remove
        </button>
      ) : null}
    </div>
  );
}

async function uploadWhole(frame: string, file: File): Promise<{ ok: true; video: boolean } | { ok: false; error: string }> {
  const body = new FormData();
  body.set("key", frame);
  body.set("file", file);
  const response = await fetch("/api/admin/media", { method: "POST", body });
  const payload = (await response.json().catch(() => ({}))) as { error?: string; video?: boolean };
  if (!response.ok) return { ok: false, error: payload.error ?? "Could not save the file." };
  return { ok: true, video: Boolean(payload.video) };
}

async function uploadInPieces(
  frame: string,
  file: File,
  onProgress: (message: string) => void,
): Promise<{ ok: true; video: boolean } | { ok: false; error: string }> {
  const started = await fetch("/api/admin/media/chunk", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "start", key: frame, size: file.size }),
  });
  const startPayload = (await started.json().catch(() => ({}))) as { id?: string; error?: string };
  if (!started.ok || !startPayload.id) return { ok: false, error: startPayload.error ?? "Could not start the upload." };
  const piece = 1_200_000;
  const total = Math.ceil(file.size / piece);
  for (let index = 0; index < total; index += 1) {
    onProgress(`Uploading the video… part ${index + 1} of ${total}`);
    const body = new FormData();
    body.set("id", startPayload.id);
    body.set("index", String(index));
    body.set("file", file.slice(index * piece, Math.min(file.size, (index + 1) * piece)));
    const response = await fetch("/api/admin/media/chunk", { method: "POST", body });
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) return { ok: false, error: payload.error ?? "Could not save the file." };
  }
  const finished = await fetch("/api/admin/media/chunk", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "finish", id: startPayload.id }),
  });
  const finishPayload = (await finished.json().catch(() => ({}))) as { error?: string; video?: boolean };
  if (!finished.ok) return { ok: false, error: finishPayload.error ?? "Could not save the file." };
  return { ok: true, video: Boolean(finishPayload.video) };
}

function PhotoControl({
  frame,
  label,
  alt,
  uploaded,
  video = false,
  film = false,
  onAlt,
  onDone,
  showAlt = true,
}: {
  frame: string;
  label: string;
  alt: string;
  uploaded: boolean;
  video?: boolean;
  /** This frame accepts a photograph or a video. */
  film?: boolean;
  onAlt: (value: string) => void;
  onDone: (frame: string, uploaded: boolean, video: boolean) => void;
  showAlt?: boolean;
}) {
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function upload(file: File | null) {
    if (!file) return;
    const filmFile = file.type.startsWith("video/") || /\.(mp4|mov|webm)$/i.test(file.name);
    if (filmFile && file.size > 25_000_000) {
      const size = (file.size / 1_000_000).toFixed(1);
      setMessage(`This video is ${size} MB. Use a clip under 25 MB. An MP4 is the reliable choice.`);
      return;
    }
    setPending(true);
    setMessage(filmFile ? "Uploading the video…" : null);
    const response = file.size > 3_000_000 ? await uploadInPieces(frame, file, setMessage) : await uploadWhole(frame, file);
    setPending(false);
    if (!response.ok) {
      setMessage(response.error);
      return;
    }
    onDone(frame, true, response.video);
    setMessage(response.video ? "Video saved." : "Photograph saved.");
  }

  async function remove() {
    setPending(true);
    setMessage(null);
    const response = await fetch(`/api/admin/media?key=${encodeURIComponent(frame)}`, { method: "DELETE" });
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    setPending(false);
    if (!response.ok) {
      setMessage(payload.error ?? "Could not remove the photograph.");
      return;
    }
    onDone(frame, false, false);
    setMessage(frame === "heroDental" ? "The reception video is showing again." : "The frame is a placeholder again.");
  }

  return (
    <fieldset className="space-y-3 border border-ink/10 p-4">
      <legend className="px-1 text-sm font-medium">{label}</legend>
      {uploaded && video ? (
        <video src={`/media/${frame}`} muted playsInline controls className="aspect-[4/5] max-h-[28rem] w-full max-w-sm bg-ink object-cover" />
      ) : uploaded ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/media/${frame}?t=${frame}`} alt="" className="h-36 w-full object-cover" />
      ) : frame === "heroDental" ? (
        <p className="text-sm text-brown">The reception video that came with the website is showing. Upload a photograph or video here to replace it. MP4, MOV, or WebM, up to 25 MB.</p>
      ) : (
        <p className="text-sm text-brown">{film ? "Photograph or video to follow. MP4, MOV, or WebM, up to 25 MB." : "Photograph to follow"}</p>
      )}
      {showAlt ? <Field label="Description for someone who cannot see the photograph" value={alt} onChange={onAlt} /> : null}
      <label className="block text-sm">
        <span className="text-brown">Replace</span>
        <input
          type="file"
          accept={film ? "image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm" : "image/jpeg,image/png,image/webp"}
          className="mt-1 block w-full text-sm"
          disabled={pending}
          onChange={(event) => {
            const file = event.target.files?.[0] ?? null;
            void upload(file);
            event.target.value = "";
          }}
        />
      </label>
      {uploaded ? (
        <button type="button" className="h-10 border border-ink/15 px-3 text-sm" disabled={pending} onClick={() => void remove()}>
          Use the placeholder again
        </button>
      ) : null}
      {message ? <p className="text-sm text-brown">{message}</p> : null}
    </fieldset>
  );
}

function PagePart({
  place,
  dark = false,
  preview,
  children,
}: {
  place: string;
  dark?: boolean;
  preview: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="border border-ink/15">
      <div className={dark ? "bg-ink p-4 text-paper sm:p-5" : "bg-neutral/70 p-4 text-ink sm:p-5"}>
        <p className="text-[0.65rem] font-semibold tracking-[0.16em] text-red uppercase">{place}</p>
        <div className="mt-3">{preview}</div>
      </div>
      <div className="space-y-4 p-4">{children}</div>
    </section>
  );
}

export function Editor({
  initial,
  hoursShared,
  photos,
  videos,
  durable,
}: {
  initial: SiteDocument;
  hoursShared: boolean;
  photos: string[];
  videos: string[];
  durable: boolean;
}) {
  const router = useRouter();
  const [doc, setDoc] = useState(initial);
  const [section, setSection] = useState<Section>("clinic");
  const [uploaded, setUploaded] = useState(() => new Set(photos));
  const [films, setFilms] = useState(() => new Set(videos));
  const [updateHoursFaq, setUpdateHoursFaq] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function markMedia(frame: string, present: boolean, video: boolean) {
    setUploaded((current) => {
      const next = new Set(current);
      if (present) next.add(frame);
      else next.delete(frame);
      return next;
    });
    setFilms((current) => {
      const next = new Set(current);
      if (present && video) next.add(frame);
      else next.delete(frame);
      return next;
    });
  }

  function patch(next: Partial<SiteDocument>) {
    setDoc((current) => ({ ...current, ...next }));
  }

  async function save() {
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ document: doc, updateHoursFaq }),
      });
      const body = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(body.error ?? "Could not save.");
        return;
      }
      setMessage("Saved. The public pages will show this on the next visit.");
    } catch {
      setError("Could not reach the editor.");
    } finally {
      setPending(false);
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.refresh();
  }

  const clinic = doc.clinic;

  return (
    <div className="shell py-8 pb-28">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-brown">Clinic editor</p>
          <h1 className="mt-2 font-display text-4xl tracking-[-0.04em]">Edit the website</h1>
        </div>
        <button type="button" className="h-11 border border-ink/15 px-4 text-sm" onClick={() => void logout()}>
          Sign out
        </button>
      </div>
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-brown">
        Choose the page on the left. Change the words or the picture for that part of the site, then press Save. The
        colours and the layout stay the same.
      </p>
      {!durable ? (
        <p className="mt-4 border border-red/40 bg-red/5 p-4 text-sm text-red">
          This server is not connected to the clinic database. A save would not last. Use the same database connection as
          the patient schedule.
        </p>
      ) : null}
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <nav className="flex gap-2 overflow-x-auto pb-1 lg:sticky lg:top-6 lg:flex-col lg:overflow-visible" aria-label="Pages you can edit">
        {sections.map(([id, label, help]) => (
          <button
            key={id}
            type="button"
            aria-pressed={section === id}
            onClick={() => setSection(id)}
            className={`min-w-[14rem] shrink-0 px-3 py-3 text-left lg:min-w-0 ${section === id ? "bg-ink text-paper" : "border border-ink/15"}`}
          >
            <span className="block text-sm font-medium">{label}</span>
            <span className={`mt-1 block text-xs leading-snug ${section === id ? "text-paper/75" : "text-brown"}`}>{help}</span>
          </button>
        ))}
      </nav>

      <div className="space-y-6">
        {section === "clinic" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <PhotoControl
                frame="logo"
                label={picturePlaces.logo}
                alt={doc.alts.logo ?? ""}
                uploaded={uploaded.has("logo")}
                onAlt={(logo) => patch({ alts: { ...doc.alts, logo } })}
                onDone={markMedia}
              />
            </div>
            <Field label="Clinic name" value={clinic.name} onChange={(name) => patch({ clinic: { ...clinic, name } })} />
            <Field label="Phone, as people should read it" value={clinic.phoneDisplay} onChange={(phoneDisplay) => patch({ clinic: { ...clinic, phoneDisplay } })} />
            <Field label="Phone link, with country code" value={clinic.phoneTel} onChange={(phoneTel) => patch({ clinic: { ...clinic, phoneTel } })} />
            <Field label="Email" value={clinic.email} onChange={(email) => patch({ clinic: { ...clinic, email } })} />
            <Field label="Address line 1" value={clinic.line1} onChange={(line1) => patch({ clinic: { ...clinic, line1 } })} />
            <Field label="Address line 2" value={clinic.line2} onChange={(line2) => patch({ clinic: { ...clinic, line2 } })} />
            <Field label="City" value={clinic.city} onChange={(city) => patch({ clinic: { ...clinic, city } })} />
            <Field label="Region" value={clinic.region} onChange={(region) => patch({ clinic: { ...clinic, region } })} />
            <Field label="Postal code" value={clinic.postalCode} onChange={(postalCode) => patch({ clinic: { ...clinic, postalCode } })} />
            <Field label="Country" value={clinic.country} onChange={(country) => patch({ clinic: { ...clinic, country } })} />
            <Field label="Map link" value={clinic.mapUrl} onChange={(mapUrl) => patch({ clinic: { ...clinic, mapUrl } })} />
            <Field label="Map pin latitude" value={String(clinic.latitude)} onChange={(value) => patch({ clinic: { ...clinic, latitude: Number(value) } })} />
            <Field label="Map pin longitude" value={String(clinic.longitude)} onChange={(value) => patch({ clinic: { ...clinic, longitude: Number(value) } })} />
            <div className="sm:col-span-2">
              <Field label="Parking and step-free access" value={clinic.parkingNote} onChange={(parkingNote) => patch({ clinic: { ...clinic, parkingNote } })} area />
            </div>
            <Field label="Facebook link" value={clinic.facebookUrl} onChange={(facebookUrl) => patch({ clinic: { ...clinic, facebookUrl } })} />
            <Check label="Show Facebook" checked={clinic.facebookVisible} onChange={(facebookVisible) => patch({ clinic: { ...clinic, facebookVisible } })} />
            <Field label="Instagram link" value={clinic.instagramUrl} onChange={(instagramUrl) => patch({ clinic: { ...clinic, instagramUrl } })} />
            <Check label="Show Instagram" checked={clinic.instagramVisible} onChange={(instagramVisible) => patch({ clinic: { ...clinic, instagramVisible } })} />
          </div>
        ) : null}

        {section === "hours" ? (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-brown">
              {hoursShared
                ? "These hours are printed on the website and shared with the patient schedule. Closing a day removes those bookable times. It does not cancel a visit that is already booked."
                : "These hours are printed on the website. Closing a day here does not yet change the patient schedule."}
            </p>
            {doc.hours.map((day, index) => (
              <div key={day.weekday} className="grid items-end gap-3 border border-ink/10 p-4 sm:grid-cols-[8rem_1fr_1fr_auto]">
                <p className="text-sm font-medium">{DAY_NAMES[day.weekday]}</p>
                <Field
                  label="Opens"
                  value={day.opens}
                  onChange={(opens) => {
                    const hours = doc.hours.slice();
                    hours[index] = { ...day, opens };
                    patch({ hours });
                  }}
                />
                <Field
                  label="Closes"
                  value={day.closes}
                  onChange={(closes) => {
                    const hours = doc.hours.slice();
                    hours[index] = { ...day, closes };
                    patch({ hours });
                  }}
                />
                <Check
                  label="Closed"
                  checked={day.closed}
                  onChange={(closed) => {
                    const hours = doc.hours.slice();
                    hours[index] = { ...day, closed };
                    patch({ hours });
                  }}
                />
              </div>
            ))}
            <Field label="Note under the hours" value={doc.hoursNote} onChange={(hoursNote) => patch({ hoursNote })} area />
            <Check
              label="Also update the opening-hours question on the contact page"
              checked={updateHoursFaq}
              onChange={setUpdateHoursFaq}
            />
          </div>
        ) : null}

        {section === "booking" ? (
          <div className="space-y-4">
            <Check label="Accept online booking on this website" checked={doc.bookingOpen} onChange={(bookingOpen) => patch({ bookingOpen })} />
            <p className="text-sm text-brown">
              Turning this off asks people to call. It does not by itself close times inside the patient schedule. Closing a
              day in Hours does.
            </p>
            <Field label="Line above the time picker" value={doc.bookingLede} onChange={(bookingLede) => patch({ bookingLede })} area />
            <p className="text-sm text-brown">The schedule only books 30-minute visits. This line can say that. It does not change the length of a visit.</p>
            <Field label="Heading when booking is off" value={doc.bookingClosedTitle} onChange={(bookingClosedTitle) => patch({ bookingClosedTitle })} />
            <Field label="Message when booking is off" value={doc.bookingClosedBody} onChange={(bookingClosedBody) => patch({ bookingClosedBody })} area />
            <div className="space-y-4">
              {doc.reasons.map((reason, index) => (
                <div key={reason.id} className="space-y-3 border border-ink/10 p-4">
                  <p className="text-sm font-medium">{reason.id}</p>
                  <Field
                    label="Name on the website"
                    value={reason.title}
                    onChange={(title) => {
                      const reasons = doc.reasons.slice();
                      reasons[index] = { ...reason, title };
                      patch({ reasons });
                    }}
                  />
                  <Field
                    label="Short line"
                    value={reason.detail}
                    onChange={(detail) => {
                      const reasons = doc.reasons.slice();
                      reasons[index] = { ...reason, detail };
                      patch({ reasons });
                    }}
                  />
                  <Check
                    label="Hide this reason"
                    checked={reason.hidden}
                    onChange={(hidden) => {
                      const reasons = doc.reasons.slice();
                      reasons[index] = { ...reason, hidden };
                      patch({ reasons });
                    }}
                  />
                </div>
              ))}
            </div>
            <p className="text-sm text-brown">
              These are the only visit types the patient schedule accepts. A new type has to be added there before patients
              can book it.
            </p>
          </div>
        ) : null}

        {section === "services" ? (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-brown">This is the top of the Services page, before the list of treatments.</p>
            <Field label="Small label above the heading" value={doc.servicesPage.eyebrow} onChange={(eyebrow) => patch({ servicesPage: { ...doc.servicesPage, eyebrow } })} />
            <Field label="Heading" value={doc.servicesPage.headline} onChange={(headline) => patch({ servicesPage: { ...doc.servicesPage, headline } })} />
            <Field label="Introduction" value={doc.servicesPage.lede} onChange={(lede) => patch({ servicesPage: { ...doc.servicesPage, lede } })} area />
            <Field label="Availability note" value={doc.servicesPage.note} onChange={(note) => patch({ servicesPage: { ...doc.servicesPage, note } })} area />
            <Field label="Enquiry button" value={doc.servicesPage.enquire} onChange={(enquire) => patch({ servicesPage: { ...doc.servicesPage, enquire } })} />
            <Field label="Booking button" value={doc.servicesPage.book} onChange={(book) => patch({ servicesPage: { ...doc.servicesPage, book } })} />
            <p className="pt-4 text-sm font-medium">Each treatment</p>
            {doc.services.map((service, index) => (
              <div key={service.id} className={`space-y-3 border border-ink/10 p-4 ${service.hidden ? "opacity-60" : ""}`}>
                <Field
                  label="Title"
                  value={service.title}
                  onChange={(title) => {
                    const services = doc.services.slice();
                    services[index] = { ...service, title };
                    patch({ services });
                  }}
                />
                <Field
                  label="Summary"
                  value={service.summary}
                  onChange={(summary) => {
                    const services = doc.services.slice();
                    services[index] = { ...service, summary };
                    patch({ services });
                  }}
                />
                <Field
                  label="Description, one paragraph per line"
                  value={service.body.join("\n\n")}
                  onChange={(value) => {
                    const services = doc.services.slice();
                    services[index] = { ...service, body: value.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean) };
                    patch({ services });
                  }}
                  area
                />
                <label className="block text-sm">
                  <span className="text-brown">Photograph</span>
                  <select
                    className="mt-1 h-11 w-full border border-ink/15 bg-paper px-3"
                    value={service.image}
                    onChange={(event) => {
                      const services = doc.services.slice();
                      services[index] = { ...service, image: event.target.value as PhotoKey };
                      patch({ services });
                    }}
                  >
                    {PHOTO_KEYS.map((key) => (
                      <option key={key} value={key}>
                        {PHOTO_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </label>
                <RowActions
                  index={index}
                  length={doc.services.length}
                  hidden={service.hidden}
                  onMove={(direction) => patch({ services: move(doc.services, index, direction) })}
                  onHide={(hidden) => {
                    const services = doc.services.slice();
                    services[index] = { ...service, hidden };
                    patch({ services });
                  }}
                  onRemove={() => patch({ services: doc.services.filter((_, item) => item !== index) })}
                />
              </div>
            ))}
            <button
              type="button"
              className="h-11 border border-ink/15 px-4 text-sm"
              onClick={() =>
                patch({
                  services: [
                    ...doc.services,
                    { id: nid("service"), title: "New treatment", summary: "", body: ["Describe the treatment."], image: "serviceGeneral", hidden: false },
                  ],
                })
              }
            >
              Add a service
            </button>
          </div>
        ) : null}

        {section === "photos" ? (
          <div className="space-y-4">
            <p className="text-sm text-brown">
              The home portrait and the appointments block take a photograph or a video. Use an MP4, MOV, or WebM up to 25 MB. An MP4 is the reliable choice. Videos are silent. The home video moves as a visitor scrolls, and the appointments video loops. The same upload is also on the Homepage, next to a picture of that part of the page. The logo is separate so a treatment photograph is not used in its place by mistake.
            </p>
            <PhotoControl
              frame="logo"
              label={picturePlaces.logo}
              alt={doc.alts.logo ?? ""}
              uploaded={uploaded.has("logo")}
              onAlt={(logo) => patch({ alts: { ...doc.alts, logo } })}
              onDone={markMedia}
            />
            {PHOTO_KEYS.map((key) => (
              <PhotoControl
                key={key}
                frame={key}
                label={picturePlaces[key] ?? PHOTO_LABELS[key]}
                alt={doc.alts[key] ?? ""}
                uploaded={uploaded.has(key)}
                video={films.has(key)}
                film={(FILM_KEYS as readonly string[]).includes(key)}
                onAlt={(value) => patch({ alts: { ...doc.alts, [key]: value } })}
                onDone={markMedia}
              />
            ))}
          </div>
        ) : null}

        {section === "home" ? (
          <div className="space-y-8">
            <PagePart
              place="Top of the homepage"
              dark
              preview={
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1.15fr)_minmax(8rem,0.7fr)]">
                  <div>
                    <p className="text-[0.65rem] tracking-[0.14em] uppercase opacity-70">{doc.home.hero.eyebrow}</p>
                    <p className="mt-2 font-display text-3xl leading-none tracking-[-0.04em]">{doc.home.hero.headline}</p>
                    <p className="mt-2 max-w-md text-xs leading-relaxed text-paper/75">{doc.home.hero.supporting}</p>
                    <div className="mt-3 flex flex-wrap gap-2 text-[0.7rem]">
                      <span className="bg-red px-2 py-1">{doc.home.hero.primaryCta}</span>
                      <span className="border border-white/30 px-2 py-1">{doc.home.hero.secondaryCta}</span>
                    </div>
                    <p className="mt-2 text-[0.7rem] text-paper/60">{doc.home.hero.originalHeadline}</p>
                  </div>
                  <div className="grid min-h-32 place-items-center border border-white/30 bg-neutral/15 px-3 text-center text-[0.65rem] tracking-[0.12em] uppercase">
                    Photograph or video
                  </div>
                </div>
              }
            >
              <Field label="Eyebrow" value={doc.home.hero.eyebrow} onChange={(eyebrow) => patch({ home: { ...doc.home, hero: { ...doc.home.hero, eyebrow } } })} />
              <Field label="Headline" value={doc.home.hero.headline} onChange={(headline) => patch({ home: { ...doc.home, hero: { ...doc.home.hero, headline } } })} />
              <Field label="Supporting line" value={doc.home.hero.supporting} onChange={(supporting) => patch({ home: { ...doc.home, hero: { ...doc.home.hero, supporting } } })} area />
              <Field label="Smaller line under the buttons" value={doc.home.hero.originalHeadline} onChange={(originalHeadline) => patch({ home: { ...doc.home, hero: { ...doc.home.hero, originalHeadline } } })} />
              <Field label="First button" value={doc.home.hero.primaryCta} onChange={(primaryCta) => patch({ home: { ...doc.home, hero: { ...doc.home.hero, primaryCta } } })} />
              <Field label="Second button" value={doc.home.hero.secondaryCta} onChange={(secondaryCta) => patch({ home: { ...doc.home, hero: { ...doc.home.hero, secondaryCta } } })} />
              <PhotoControl
                frame="heroDental"
                label="The video behind this part"
                alt={doc.alts.heroDental ?? ""}
                uploaded={uploaded.has("heroDental")}
                video={films.has("heroDental")}
                film
                onAlt={(value) => patch({ alts: { ...doc.alts, heroDental: value } })}
                onDone={markMedia}
              />
            </PagePart>
            <PagePart
              place="Introduction, under the top"
              preview={
                <div>
                  <p className="text-[0.65rem] tracking-[0.14em] uppercase text-brown">{doc.home.introduction.eyebrow}</p>
                  <p className="mt-2 font-display text-2xl leading-none tracking-[-0.04em]">{doc.home.introduction.headline}</p>
                  <p className="mt-2 max-w-md text-xs leading-relaxed text-brown">{doc.home.introduction.body}</p>
                </div>
              }
            >
              <Field label="Introduction eyebrow" value={doc.home.introduction.eyebrow} onChange={(eyebrow) => patch({ home: { ...doc.home, introduction: { ...doc.home.introduction, eyebrow } } })} />
              <Field label="Introduction headline" value={doc.home.introduction.headline} onChange={(headline) => patch({ home: { ...doc.home, introduction: { ...doc.home.introduction, headline } } })} />
              <Field label="Introduction" value={doc.home.introduction.body} onChange={(body) => patch({ home: { ...doc.home, introduction: { ...doc.home.introduction, body } } })} area />
            </PagePart>
            <PagePart
              place="Services strip"
              preview={
                <div>
                  <p className="text-[0.65rem] tracking-[0.14em] uppercase text-brown">{doc.home.services.eyebrow}</p>
                  <p className="mt-2 font-display text-2xl leading-none tracking-[-0.04em]">{doc.home.services.headline}</p>
                  <p className="mt-2 max-w-md text-xs leading-relaxed text-brown">{doc.home.services.intro}</p>
                </div>
              }
            >
              <Field label="Services eyebrow" value={doc.home.services.eyebrow} onChange={(eyebrow) => patch({ home: { ...doc.home, services: { ...doc.home.services, eyebrow } } })} />
              <Field label="Services headline" value={doc.home.services.headline} onChange={(headline) => patch({ home: { ...doc.home, services: { ...doc.home.services, headline } } })} />
              <Field label="Services introduction" value={doc.home.services.intro} onChange={(intro) => patch({ home: { ...doc.home, services: { ...doc.home.services, intro } } })} area />
            </PagePart>
            <PagePart
              place="Why patients choose the clinic"
              preview={
                <div>
                  <p className="text-[0.65rem] tracking-[0.14em] uppercase text-brown">{doc.home.why.eyebrow}</p>
                  <p className="mt-2 font-display text-2xl leading-none tracking-[-0.04em]">{doc.home.why.headline}</p>
                </div>
              }
            >
              <Field label="Why eyebrow" value={doc.home.why.eyebrow} onChange={(eyebrow) => patch({ home: { ...doc.home, why: { ...doc.home.why, eyebrow } } })} />
              <Field label="Why headline" value={doc.home.why.headline} onChange={(headline) => patch({ home: { ...doc.home, why: { ...doc.home.why, headline } } })} />
              <Pieces
                items={doc.home.why.pillars}
                onChange={(pillars) => patch({ home: { ...doc.home, why: { ...doc.home.why, pillars } } })}
                addLabel="Add a point"
              />
            </PagePart>
            <PagePart
              place="Visit steps"
              preview={
                <div>
                  <p className="text-[0.65rem] tracking-[0.14em] uppercase text-brown">{doc.home.journey.eyebrow}</p>
                  <p className="mt-2 font-display text-2xl leading-none tracking-[-0.04em]">{doc.home.journey.headline}</p>
                  <p className="mt-2 max-w-md text-xs leading-relaxed text-brown">{doc.home.journey.note}</p>
                </div>
              }
            >
              <Field label="Visit steps eyebrow" value={doc.home.journey.eyebrow} onChange={(eyebrow) => patch({ home: { ...doc.home, journey: { ...doc.home.journey, eyebrow } } })} />
              <Field label="Visit steps headline" value={doc.home.journey.headline} onChange={(headline) => patch({ home: { ...doc.home, journey: { ...doc.home.journey, headline } } })} />
              <Field label="Visit steps note" value={doc.home.journey.note} onChange={(note) => patch({ home: { ...doc.home, journey: { ...doc.home.journey, note } } })} area />
              <PhotoControl
                frame="patientExperience"
                label={picturePlaces.patientExperience}
                alt={doc.alts.patientExperience ?? ""}
                uploaded={uploaded.has("patientExperience")}
                onAlt={(value) => patch({ alts: { ...doc.alts, patientExperience: value } })}
                onDone={markMedia}
              />
              <Pieces
                items={doc.home.journey.steps}
                onChange={(steps) => patch({ home: { ...doc.home, journey: { ...doc.home.journey, steps } } })}
                addLabel="Add a step"
              />
            </PagePart>
            <PagePart
              place="Appointments, near the bottom of the homepage"
              dark
              preview={
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(7rem,0.55fr)]">
                  <div>
                    <p className="text-[0.65rem] tracking-[0.14em] text-red uppercase">{doc.home.closing.eyebrow}</p>
                    <p className="mt-2 font-display text-3xl leading-none tracking-[-0.04em]">{doc.home.closing.headline}</p>
                    <p className="mt-2 max-w-md text-xs leading-relaxed text-paper/75">{doc.home.closing.body}</p>
                    <p className="mt-3 inline-block bg-red px-2 py-1 text-[0.7rem]">{doc.home.closing.cta}</p>
                  </div>
                  <div className="grid min-h-28 place-items-center border border-white/30 px-3 text-center text-[0.65rem] tracking-[0.12em] uppercase">
                    Photograph or video
                  </div>
                </div>
              }
            >
              <Field label="Closing eyebrow" value={doc.home.closing.eyebrow} onChange={(eyebrow) => patch({ home: { ...doc.home, closing: { ...doc.home.closing, eyebrow } } })} />
              <Field label="Closing headline" value={doc.home.closing.headline} onChange={(headline) => patch({ home: { ...doc.home, closing: { ...doc.home.closing, headline } } })} />
              <Field label="Closing invitation" value={doc.home.closing.body} onChange={(body) => patch({ home: { ...doc.home, closing: { ...doc.home.closing, body } } })} area />
              <Field label="Closing button" value={doc.home.closing.cta} onChange={(cta) => patch({ home: { ...doc.home, closing: { ...doc.home.closing, cta } } })} />
              <PhotoControl
                frame="closingVisit"
                label="The frame beside this part"
                alt={doc.alts.closingVisit ?? ""}
                uploaded={uploaded.has("closingVisit")}
                video={films.has("closingVisit")}
                film
                onAlt={(value) => patch({ alts: { ...doc.alts, closingVisit: value } })}
                onDone={markMedia}
              />
            </PagePart>
            <PagePart
              place="Map and address band"
              preview={
                <div>
                  <p className="text-[0.65rem] tracking-[0.14em] uppercase text-brown">{doc.home.location.eyebrow}</p>
                  <p className="mt-2 font-display text-2xl leading-none tracking-[-0.04em]">{doc.home.location.headline}</p>
                  <p className="mt-3 text-[0.7rem]">
                    {doc.home.location.cta} · {doc.home.location.directions}
                  </p>
                </div>
              }
            >
              <Field label="Location eyebrow" value={doc.home.location.eyebrow} onChange={(eyebrow) => patch({ home: { ...doc.home, location: { ...doc.home.location, eyebrow } } })} />
              <Field label="Location headline" value={doc.home.location.headline} onChange={(headline) => patch({ home: { ...doc.home, location: { ...doc.home.location, headline } } })} />
              <Field label="Location button" value={doc.home.location.cta} onChange={(cta) => patch({ home: { ...doc.home, location: { ...doc.home.location, cta } } })} />
              <Field label="Directions button" value={doc.home.location.directions} onChange={(directions) => patch({ home: { ...doc.home, location: { ...doc.home.location, directions } } })} />
              <PhotoControl
                frame="clinicInterior"
                label={picturePlaces.clinicInterior}
                alt={doc.alts.clinicInterior ?? ""}
                uploaded={uploaded.has("clinicInterior")}
                onAlt={(value) => patch({ alts: { ...doc.alts, clinicInterior: value } })}
                onDone={markMedia}
              />
            </PagePart>
          </div>
        ) : null}

        {section === "about" ? (
          <div className="space-y-4">
            <p className="text-sm font-medium">The short clinic note on the homepage</p>
            <Field label="Small label above the heading" value={doc.home.about.eyebrow} onChange={(eyebrow) => patch({ home: { ...doc.home, about: { ...doc.home.about, eyebrow } } })} />
            <Field label="Heading" value={doc.home.about.headline} onChange={(headline) => patch({ home: { ...doc.home, about: { ...doc.home.about, headline } } })} />
            <Field label="Text" value={doc.home.about.body} onChange={(body) => patch({ home: { ...doc.home, about: { ...doc.home.about, body } } })} area />
            <Field label="Button" value={doc.home.about.cta} onChange={(cta) => patch({ home: { ...doc.home, about: { ...doc.home.about, cta } } })} />
            <PhotoControl
              frame="aboutClinic"
              label={picturePlaces.aboutClinic}
              alt={doc.alts.aboutClinic ?? ""}
              uploaded={uploaded.has("aboutClinic")}
              onAlt={(value) => patch({ alts: { ...doc.alts, aboutClinic: value } })}
              onDone={markMedia}
            />
            <p className="pt-4 text-sm font-medium">The About page itself</p>
            <Field label="Small label above the heading" value={doc.about.eyebrow} onChange={(eyebrow) => patch({ about: { ...doc.about, eyebrow } })} />
            <Field label="About headline" value={doc.about.headline} onChange={(headline) => patch({ about: { ...doc.about, headline } })} />
            <Field label="About introduction" value={doc.about.lede} onChange={(lede) => patch({ about: { ...doc.about, lede } })} area />
            <Field label="Care heading" value={doc.about.philosophyTitle} onChange={(philosophyTitle) => patch({ about: { ...doc.about, philosophyTitle } })} />
            <Field
              label="Care paragraphs, one per block"
              value={doc.about.philosophy.join("\n\n")}
              onChange={(value) =>
                patch({
                  about: {
                    ...doc.about,
                    philosophy: value.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean),
                  },
                })
              }
              area
            />
            <Field label="Rooms heading" value={doc.about.environmentTitle} onChange={(environmentTitle) => patch({ about: { ...doc.about, environmentTitle } })} />
            <Field label="Rooms paragraph" value={doc.about.environmentBody} onChange={(environmentBody) => patch({ about: { ...doc.about, environmentBody } })} area />
            {doc.gallery.map((item, index) => (
              <div key={`${item.image}-${index}`} className="grid gap-3 border border-ink/10 p-4 sm:grid-cols-2">
                <label className="block text-sm">
                  <span className="text-brown">Picture</span>
                  <select
                    className="mt-1 h-11 w-full border border-ink/15 bg-paper px-3"
                    value={item.image}
                    onChange={(event) => {
                      const gallery = doc.gallery.slice();
                      gallery[index] = { ...item, image: event.target.value as PhotoKey };
                      patch({ gallery });
                    }}
                  >
                    {PHOTO_KEYS.map((key) => (
                      <option key={key} value={key}>
                        {PHOTO_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </label>
                <Field
                  label="Caption"
                  value={item.caption}
                  onChange={(caption) => {
                    const gallery = doc.gallery.slice();
                    gallery[index] = { ...item, caption };
                    patch({ gallery });
                  }}
                />
              </div>
            ))}
            <p className="pt-4 text-sm font-medium">The dentists</p>
            <Field label="Heading above the names" value={doc.about.teamTitle} onChange={(teamTitle) => patch({ about: { ...doc.about, teamTitle } })} />
            <Field label="Team introduction" value={doc.about.teamBody} onChange={(teamBody) => patch({ about: { ...doc.about, teamBody } })} area />
            <Field label="Line shown when a biography has not been written yet" value={doc.about.teamEmpty} onChange={(teamEmpty) => patch({ about: { ...doc.about, teamEmpty } })} />
            {doc.team.map((person, index) => (
              <div key={person.id} className={`space-y-3 border border-ink/10 p-4 ${person.hidden ? "opacity-60" : ""}`}>
                <Field
                  label="Name"
                  value={person.name}
                  onChange={(name) => {
                    const team = doc.team.slice();
                    team[index] = { ...person, name };
                    patch({ team });
                  }}
                />
                <Field
                  label="Qualifications"
                  value={person.qualifications}
                  onChange={(qualifications) => {
                    const team = doc.team.slice();
                    team[index] = { ...person, qualifications };
                    patch({ team });
                  }}
                />
                <Field
                  label="Biography"
                  value={person.bio}
                  onChange={(bio) => {
                    const team = doc.team.slice();
                    team[index] = { ...person, bio };
                    patch({ team });
                  }}
                  area
                />
                <PhotoControl
                  frame={`team-${person.id}`}
                  label="Portrait"
                  alt={person.name}
                  showAlt={false}
                  uploaded={uploaded.has(`team-${person.id}`)}
                  onAlt={() => undefined}
                  onDone={markMedia}
                />
                <RowActions
                  index={index}
                  length={doc.team.length}
                  hidden={person.hidden}
                  onMove={(direction) => patch({ team: move(doc.team, index, direction) })}
                  onHide={(hidden) => {
                    const team = doc.team.slice();
                    team[index] = { ...person, hidden };
                    patch({ team });
                  }}
                  onRemove={() => patch({ team: doc.team.filter((_, item) => item !== index) })}
                />
              </div>
            ))}
            <button
              type="button"
              className="h-11 border border-ink/15 px-4 text-sm"
              onClick={() =>
                patch({
                  team: [...doc.team, { id: nid("person"), name: "New team member", qualifications: "", bio: "", hidden: false }],
                })
              }
            >
              Add a team member
            </button>
            <p className="pt-4 text-sm font-medium">Bottom of the About page</p>
            <Field label="Heading" value={doc.about.ctaTitle} onChange={(ctaTitle) => patch({ about: { ...doc.about, ctaTitle } })} />
            <Field label="Paragraph" value={doc.about.ctaBody} onChange={(ctaBody) => patch({ about: { ...doc.about, ctaBody } })} area />
          </div>
        ) : null}

        {section === "contact" ? (
          <div className="space-y-4">
            <p className="text-sm font-medium">Top of the contact page</p>
            <Field label="Small label above the heading" value={doc.contact.eyebrow} onChange={(eyebrow) => patch({ contact: { ...doc.contact, eyebrow } })} />
            <Field label="Heading" value={doc.contact.headline} onChange={(headline) => patch({ contact: { ...doc.contact, headline } })} />
            <Field label="Opening paragraph" value={doc.contact.lede} onChange={(lede) => patch({ contact: { ...doc.contact, lede } })} area />
            <p className="pt-4 text-sm font-medium">The message form</p>
            <Field label="Heading above the form" value={doc.contact.formTitle} onChange={(formTitle) => patch({ contact: { ...doc.contact, formTitle } })} />
            <Field label="Enquiry note" value={doc.contact.formNote} onChange={(formNote) => patch({ contact: { ...doc.contact, formNote } })} area />
            <p className="pt-4 text-sm font-medium">Questions people ask</p>
            <Field label="Heading above the questions" value={doc.contact.faqTitle} onChange={(faqTitle) => patch({ contact: { ...doc.contact, faqTitle } })} />
            {doc.faqs.map((item, index) => (
              <div key={item.id} className={`space-y-3 border border-ink/10 p-4 ${item.hidden ? "opacity-60" : ""}`}>
                <Field
                  label="Question"
                  value={item.question}
                  onChange={(question) => {
                    const faqs = doc.faqs.slice();
                    faqs[index] = { ...item, question };
                    patch({ faqs });
                  }}
                />
                <Field
                  label="Answer"
                  value={item.answer}
                  onChange={(answer) => {
                    const faqs = doc.faqs.slice();
                    faqs[index] = { ...item, answer };
                    patch({ faqs });
                  }}
                  area
                />
                <RowActions
                  index={index}
                  length={doc.faqs.length}
                  hidden={item.hidden}
                  onMove={(direction) => patch({ faqs: move(doc.faqs, index, direction) })}
                  onHide={(hidden) => {
                    const faqs = doc.faqs.slice();
                    faqs[index] = { ...item, hidden };
                    patch({ faqs });
                  }}
                  onRemove={() => patch({ faqs: doc.faqs.filter((_, entry) => entry !== index) })}
                />
              </div>
            ))}
            <button
              type="button"
              className="h-11 border border-ink/15 px-4 text-sm"
              onClick={() =>
                patch({
                  faqs: [...doc.faqs, { id: nid("question"), question: "New question", answer: "Answer.", hidden: false }],
                })
              }
            >
              Add a question
            </button>
          </div>
        ) : null}

        {section === "other" ? (
          <div className="space-y-4">
            <p className="text-sm font-medium">The line in the footer of every page</p>
            <Field label="Footer line" value={doc.footerBlurb} onChange={(footerBlurb) => patch({ footerBlurb })} area />
            <p className="pt-4 text-sm font-medium">The privacy page</p>
            <Field label="Small label above the heading" value={doc.privacy.eyebrow} onChange={(eyebrow) => patch({ privacy: { ...doc.privacy, eyebrow } })} />
            <Field label="Heading" value={doc.privacy.headline} onChange={(headline) => patch({ privacy: { ...doc.privacy, headline } })} />
            <Field
              label="Privacy paragraphs, one per block"
              value={doc.privacy.paragraphs.join("\n\n")}
              onChange={(value) =>
                patch({
                  privacy: {
                    ...doc.privacy,
                    paragraphs: value.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean),
                  },
                })
              }
              area
            />
            <p className="pt-4 text-sm font-medium">What Google shows for each page</p>
            {(
              [
                ["home", "Homepage, in Google"],
                ["services", "Services page, in Google"],
                ["about", "About page, in Google"],
                ["contact", "Contact page, in Google"],
                ["book", "Booking page, in Google"],
                ["privacy", "Privacy page, in Google"],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="space-y-3 border border-ink/10 p-4">
                <p className="text-sm font-medium">{label}</p>
                <Field
                  label="Page title"
                  value={doc.seo[key].title}
                  onChange={(title) => patch({ seo: { ...doc.seo, [key]: { ...doc.seo[key], title } } })}
                />
                <Field
                  label="Search description"
                  value={doc.seo[key].description}
                  onChange={(description) => patch({ seo: { ...doc.seo, [key]: { ...doc.seo[key], description } } })}
                  area
                />
              </div>
            ))}
          </div>
        ) : null}
      </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-paper/95 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-brown" role="status">
            {error ?? message ?? "Nothing is public until you press Save."}
          </p>
          <button type="button" disabled={pending || !durable} className="h-11 bg-ink px-5 text-paper disabled:opacity-50" onClick={() => void save()}>
            {pending ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Pieces({ items, onChange, addLabel }: { items: Piece[]; onChange: (items: Piece[]) => void; addLabel: string }) {
  return (
    <div className="space-y-4">
      {items.map((item, index) => (
        <div key={item.id} className={`space-y-3 border border-ink/10 p-4 ${item.hidden ? "opacity-60" : ""}`}>
          <Field
            label="Title"
            value={item.title}
            onChange={(title) => {
              const next = items.slice();
              next[index] = { ...item, title };
              onChange(next);
            }}
          />
          <Field
            label="Text"
            value={item.body}
            onChange={(body) => {
              const next = items.slice();
              next[index] = { ...item, body };
              onChange(next);
            }}
            area
          />
          <RowActions
            index={index}
            length={items.length}
            hidden={item.hidden}
            onMove={(direction) => onChange(move(items, index, direction))}
            onHide={(hidden) => {
              const next = items.slice();
              next[index] = { ...item, hidden };
              onChange(next);
            }}
            onRemove={() => onChange(items.filter((_, entry) => entry !== index))}
          />
        </div>
      ))}
      <button
        type="button"
        className="h-11 border border-ink/15 px-4 text-sm"
        onClick={() => onChange([...items, { id: nid("piece"), title: "New point", body: "", hidden: false }])}
      >
        {addLabel}
      </button>
    </div>
  );
}
