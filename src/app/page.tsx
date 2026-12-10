import { AboutPreview } from "@/components/sections/AboutPreview";
import { ClosingCta } from "@/components/sections/ClosingCta";
import { Hero } from "@/components/sections/Hero";
import { Introduction } from "@/components/sections/Introduction";
import { Journey } from "@/components/sections/Journey";
import { LocationBand } from "@/components/sections/LocationBand";
import { ServicesPreview } from "@/components/sections/ServicesPreview";
import { WhyChoose } from "@/components/sections/WhyChoose";
import { JsonLd } from "@/components/seo/JsonLd";
import { createMetadata } from "@/lib/metadata";
import { dentistSchema } from "@/lib/schema";
import { getSite } from "@/lib/site";

export async function generateMetadata() {
  const site = await getSite();
  return createMetadata({
    title: site.seo.home.title,
    description: site.seo.home.description,
    path: "/",
  });
}

export default async function HomePage() {
  const site = await getSite();
  return (
    <>
      <JsonLd data={dentistSchema(site)} />
      <Hero />
      <Introduction />
      <ServicesPreview />
      <WhyChoose />
      <AboutPreview />
      <Journey />
      <LocationBand />
      <ClosingCta />
    </>
  );
}
