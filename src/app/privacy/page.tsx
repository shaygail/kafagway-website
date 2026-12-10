import { createMetadata } from "@/lib/metadata";
import { getSite } from "@/lib/site";
import { PageHero } from "@/components/sections/PageHero";

export async function generateMetadata() {
  const site = await getSite();
  return createMetadata({
    title: site.seo.privacy.title,
    description: site.seo.privacy.description,
    path: "/privacy",
  });
}

export default async function PrivacyPage() {
  const site = await getSite();
  const clinic = site.clinic;
  const privacyCopy = site.privacy;
  return (
    <>
      <PageHero id="privacy-heading" eyebrow={privacyCopy.eyebrow} title={privacyCopy.headline} />
      <article className="shell max-w-3xl space-y-6 py-[clamp(3rem,7vw,5rem)] text-ink-soft">
        {privacyCopy.paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
        <p>
          <a className="text-ink underline decoration-red underline-offset-4" href={`mailto:${clinic.email}`}>
            {clinic.email}
          </a>
        </p>
      </article>
    </>
  );
}
