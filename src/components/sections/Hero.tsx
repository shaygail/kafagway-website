import { ArrowButton } from "@/components/ui/ArrowButton";
import { MediaFrame } from "@/components/ui/MediaFrame";
import { Reveal } from "@/components/ui/Reveal";
import { ScrollStage, ScrollVideo } from "@/components/ui/ScrollVideo";
import { cn } from "@/lib/cn";
import { getSite } from "@/lib/site";

export async function Hero() {
  const { clinic, home, assets } = await getSite();
  const copy = home.hero;
  const film = Boolean(assets.heroDental.video);

  const words = (
    <Reveal>
      <p className={cn("eyebrow", film ? "text-paper" : "text-paper-soft")}>{copy.eyebrow}</p>
      <h1 id="hero-heading" className="display mt-4 max-w-[11ch]">
        {copy.headline}
      </h1>
      <p className={cn("measure mt-5 text-base sm:text-lg", film ? "text-paper" : "text-paper-soft")}>{copy.supporting}</p>
      <div className="mt-7 flex flex-col items-start gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-8">
        <ArrowButton href="/book" variant="red">
          {copy.primaryCta}
        </ArrowButton>
        <ArrowButton href="/services" variant="ghost">
          {copy.secondaryCta}
        </ArrowButton>
      </div>
      <p className="mt-5 text-sm text-paper/80">{copy.originalHeadline}</p>
    </Reveal>
  );

  const details = (
    <div className="grid gap-2 border-t border-white/20 px-5 py-4 pb-[calc(var(--booking-bar)+0.5rem)] text-[0.72rem] font-semibold tracking-[0.12em] text-paper-soft uppercase sm:px-8 md:pb-4 lg:grid-cols-3 lg:px-12">
      <p>
        {clinic.address.line1}
        <span className="hidden sm:inline">, {clinic.address.line2}</span>
      </p>
      <a className="inline-flex min-h-11 items-center lg:justify-center" href={`tel:${clinic.phone.tel}`}>
        {clinic.phone.display}
      </a>
      <p className="lg:text-right">{clinic.address.city}</p>
    </div>
  );

  if (film) {
    return (
      <ScrollStage>
        <section className="bg-ink text-paper" aria-labelledby="hero-heading">
          <div className="p-[var(--frame)]">
            <div className="flex min-h-[calc(100svh-2*var(--frame))] flex-col border border-white/25">
              <div className="relative isolate flex flex-1 flex-col justify-end overflow-hidden">
                <div className="absolute inset-x-0 top-0 -z-10 h-[48svh] lg:h-full">
                  <ScrollVideo asset={assets.heroDental} />
                  <div className="absolute inset-x-0 top-0 h-32 bg-linear-to-b from-ink/75 to-transparent" />
                  <div className="absolute inset-0 bg-linear-to-t from-ink to-transparent to-25% lg:bg-linear-to-r lg:from-ink/90 lg:via-ink/60 lg:via-35% lg:to-65%" />
                </div>
                <div className="px-5 pt-[48svh] pb-6 sm:px-8 lg:px-12 lg:pt-28 lg:pb-10">{words}</div>
              </div>
              {details}
            </div>
          </div>
        </section>
      </ScrollStage>
    );
  }

  return (
    <section className="bg-ink text-paper" aria-labelledby="hero-heading">
      <div className="p-[var(--frame)]">
        <div className="flex min-h-[calc(100svh-2*var(--frame))] flex-col border border-white/25">
          <div className="grid flex-1 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
            <div className="relative order-1 min-h-[44svh] pt-[var(--header)] lg:order-2 lg:min-h-full lg:pt-0">
              <MediaFrame
                image="heroDental"
                priority
                parallax
                entrance={false}
                fill
                className="media-zoom top-2 right-2 bottom-2 left-2 border border-white/35 sm:top-3 sm:right-3 sm:bottom-3 sm:left-3 lg:top-20 lg:right-4 lg:bottom-4 lg:left-4"
                sizes="(min-width: 1024px) 48vw, 100vw"
              />
            </div>
            <div className="order-2 flex flex-col justify-end px-5 pt-6 pb-6 sm:px-8 lg:order-1 lg:px-12 lg:pt-28 lg:pb-10">
              {words}
            </div>
          </div>
          {details}
        </div>
      </div>
    </section>
  );
}
