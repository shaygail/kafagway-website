# Kafagway Dental Center

Premium editorial website for Kafagway Dental Center, Baguio City. Next.js App Router, TypeScript, and Tailwind CSS. The site is not deployed.

The visual direction follows the written redesign brief for a calm, high-contrast clinic site. Behance blocked automated access to the White Dental reference, so unseen sections of that gallery were not guessed. Nothing here copies another clinic’s name, logo, photography, or words.

## Pages

| Path | Purpose |
| --- | --- |
| `/` | Home: framed hero, introduction, services index, three promises, clinic note, visit outline, location, closing |
| `/services` | The seven treatments published on the current clinic website |
| `/about` | Philosophy, placeholder gallery, team names with empty biographies |
| `/contact` | Phone, email, address, hours, directions, general enquiry form |
| `/book` | Clinic scheduler, phone, and a Facebook message link |
| `/privacy` | Placeholder notice. Not a legal policy |

## Run locally

```bash
npm install
npm run dev
```

Production check: `npm run build` then `npm run start`.

Canonical links use `NEXT_PUBLIC_SITE_URL` (see `.env.example`). The default is `https://kafagwaydentalcenter.com`. Change it when the domain for this redesign is confirmed.

## Clinic editor

`/admin` changes the words, hours, services, team, questions, and photographs. It does not change colours, type, or layout.

Sign in with `ADMIN_PASSWORD`. In development, when that is unset, the password is `local-clinic`. Production refuses to sign in until the password is set.

Edits are stored in the same Postgres database as the patient schedule. Set `DATABASE_URL` or `POSTGRES_URL` to that project’s Supabase pooler URI (port 6543), then redeploy. A saved variable does not reach the running site until the next deploy. Saving clinic hours writes the shared `clinic_hours` table, which is what removes or restores bookable times. It does not cancel visits already on the schedule, and it does not invent appointment slots. Turning off online booking only pauses the form on this website.

Without that database connection, production will not keep a save, and the hosted editor will not start a temporary database. `/admin` still opens and explains that the connection is missing. The public pages fall back to the files in `src/content` if the database cannot be read.

Photographs are stored in that database and served from `/media`. JPEG, PNG, or WebP, up to 6 MB. The home portrait and the appointments block also take an MP4, MOV, or WebM video, up to 25 MB. An MP4 is the reliable choice. Videos are silent. The home portrait video is tied to the scroll: it plays forward on the way down and back on the way up. The appointments video loops. Replacing a photograph hides the “Photograph to follow” label. The appointments block stays text-only until a photograph or video is uploaded. The logo is a separate upload.

## Update the words

The files below are the fallback when the database has no saved copy. The editor is the place to change them once the database is connected.

| File | What it holds |
| --- | --- |
| `src/content/clinic.ts` | Address, phone, email, Facebook, Instagram, scheduler URL, hours, map link, navigation |
| `src/content/copy.ts` | Headlines, about text, team names, FAQs, booking and privacy copy |
| `src/content/services.ts` | Treatment list |
| `src/content/assets.ts` | Image paths, alt text, and the placeholder flag |
| `src/config/site.ts` | Site name and public URL |
| `src/styles/tokens.css` | Colour tokens |

`src/content/clinic.ts` also keeps `pendingConfirmation`. Those values are **not shown** on the site. They are conflicts that still need a decision.

## Replace photographs and the logo

The homepage video is the clinic’s own: `public/videos/clinic-reception.mp4`, a phone crop beside it, and its first frame at `public/images/clinic-reception.webp`. A replacement scrolls smoothly when it has a keyframe every few frames (`ffmpeg -g 5 -bf 0`). A video fills the first screen behind the headline. A photograph uploaded there sits in a frame beside it.

Every photograph shipped here is a generated placeholder. Each frame is labelled “Photograph to follow”.

1. Put the new file at the path in `src/content/assets.ts`, or change `src` to the new path.
2. Write a real `alt` description.
3. Set `placeholder` to `false`. The on-image label disappears.

Files:

- `public/images/hero-dental.webp` (appointments block)
- `public/images/clinic-interior.webp`
- `public/images/clinic-team.webp`
- `public/images/about-clinic.webp`
- `public/images/service-general.webp`
- `public/images/service-restorative.webp`
- `public/images/service-implant.webp`
- `public/images/service-cosmetic.webp`
- `public/images/patient-experience.webp`

`service-implant.webp` is only a filename reserved by the brief. Implant treatment is **not** published on the current website, so the file is used as a neutral frame beside root canal treatment. Do not label it as implants unless the clinic confirms that service. Regenerate the abstract frames with `npm run placeholders` if you need the originals back.

The header and footer use the clinic’s supplied mark at `public/images/kafagway-logo.png`. The file arrived as a full lockup on a black field. The word “KAFAGWAY” in that file is black, so it disappears on the background. The site uses the circular red-and-tooth emblem only, with the name set in type beside it. Do not invert the PNG. Swap the file and the `logo` entry in `src/content/assets.ts` if a version with a readable wordmark is supplied.

## Enquiry form

`/contact` validates name, email, optional phone, a general message, and a privacy acknowledgement. It does not ask for medical detail.

`POST /api/enquiry` returns success only when a webhook accepts the message.

- Leave `ENQUIRY_WEBHOOK_URL` unset and the form says the message was **not** sent (HTTP 503).
- Set `ENQUIRY_WEBHOOK_URL` to a form service that accepts JSON (`name`, `email`, `phone`, `message`, `source`, `submittedAt`). HTTP 200 from that service is the only success state.

The delivery function is `deliverEnquiry` in `src/lib/enquiry.ts`.

## Booking

`/book` uses the same booking system as the patient-management app at https://kafagway-px.vercel.app/book. This site does not build a second calendar and does not invent open times. The form asks that scheduler for open times, and a confirmed visit is saved on the clinic schedule. `/booking` redirects to `/book`.

`NEXT_PUBLIC_BOOKING_URL` (see `.env.example`) is that scheduler page. The default is https://kafagway-px.vercel.app/book. This website calls its `/api/book`. The scheduler only allows itself to be framed by https://kafagwaydentalcenter.com and https://www.kafagwaydentalcenter.com, so the form is rendered here instead of in an iframe.

`/book` uses the same booking layout as the patient app: reason, date, time, and the red confirm button. “Open the scheduler in a new tab” opens the same scheduler. “Message the clinic on Facebook” stays a message link: https://www.facebook.com/kafagwaydentalcenter/

Book buttons elsewhere go to `/book`, so people stay on this website and use that scheduler.

Times in the scheduler are Philippine time. Each visit is 30 minutes. Instagram, from the current site, is https://www.instagram.com/kafagwaydental.

## What still needs the clinic

Do not launch until these are confirmed. The site prefers the current website over third-party directories when they disagree, and it does not display the conflicting numbers.

**Contact**

- Phone on the current contact page, and the number shown here: `0945-241-2990`
- Phone in the project brief and some directories, not shown: `0926 624 1684`
- Landline seen only on a third-party directory, not shown: `(074) 422-1311`
- Email on the current contact page, and the address shown here: `kafagwaydental@gmail.com`
- Email in the project brief, not shown: `kdcappointments@gmail.com`
- Address punctuation: the contact page says “Burnham Legarda Barangay”. The brief uses “Burnham–Legarda”. A directory uses a slash. The site uses the contact-page wording.
- Full address used: Third Floor, BSP Building, Kisad Road, Burnham Legarda Barangay, Baguio City, Benguet, 2600
- Map link is a Google search for that address, not a verified pin
- Coordinates in the current site’s JSON-LD (`16.4083557`, `120.5942845`) are in the structured data only. That same schema listed the street as “Third Floor”, so the pin is unconfirmed
- Facebook numeric URL also on the current site, not used as the booking link: https://www.facebook.com/104115247829755

**Hours** — copied from the current contact page and marked unconfirmed on the site:

- Sunday–Friday, 9:00 am–5:00 pm
- Saturday, 9:00 am–4:00 pm

Sunday opening is unusual. Confirm it before launch.

**Not published, so not claimed**

- Parking and step-free access
- Prices, quotations, or a fee list
- Years in practice, awards, accreditations, or clinical outcomes
- Patient testimonials. The current site has a Reviews heading and no review text
- Dentist qualifications, portraits, and biographies
- A founding story

**Team names, as published under “Our Team” on the current services page.** Confirm they are current and spelled correctly. Bios are empty on purpose.

- Dr. Joshua Rae Marcelo Bantic
- Dr. Jennifer Elaine Capiral Diaz
- Dr. Caren Joy Alipio Bugtong

**Services** are the seven on https://kafagwaydentalcenter.com/services : Consultation; Periodontics and Preventive Dentistry; Restoration and Cosmetic Dentistry; Root Canal Treatment; Oral Surgery; Dentures and Bridges; Orthodontics.

The brief’s provisional labels “General Dentistry”, “Dental Implants”, and “Prosthetic Dentistry” are not used as offerings. Implants are not named on the current site. Dentures and bridges cover the prosthetic work that is named. Availability is still marked unconfirmed.

Two lines from the current service copy were kept as the clinic’s own wording, not as new guarantees: root canal treatment is described by the clinic as painless, and oral surgery is described as handled with care. Ask the clinic if they want that wording softened before launch.

**Brand**

- Colours in `src/styles/tokens.css` are proposed: black `#171717`, paper `#FAFAF8`, red `#A52B32`, brown `#554039`, neutral `#EEE9E4`, muted `#777573`. They are not confirmed brand hex values.
- The current website’s `<title>` is “Kafagwa Dental Center” (missing a y). The visible name and schema say “Kafagway”. This site uses Kafagway.
- Photography is still placeholder. The circular emblem is from the supplied logo file. A lockup with a readable wordmark has not been supplied. The name beside the emblem is set in the site typeface.

**Still to connect**

- Enquiry webhook
- Privacy policy reviewed for the clinic
- Production domain, then set `NEXT_PUBLIC_SITE_URL`
- Analytics, if wanted. None is installed

The old “Explore Dentistry” page had no posts and was not rebuilt. The old newsletter signup and cookie banner were not carried over.
