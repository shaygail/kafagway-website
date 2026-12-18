import { ArrowButton } from "@/components/ui/ArrowButton";
import { MediaFrame } from "@/components/ui/MediaFrame";
import { Reveal } from "@/components/ui/Reveal";
import { getSite } from "@/lib/site";

export async function ClosingCta() {
  const site = await getSite();
  const copy = site.home.closing;
  const film = !site.assets.closingVisit.placeholder;
  return (
    <section className="bg-ink py-[clamp(5rem,12vw,10rem)] text-paper" aria-labelledby="closing-heading">
      <div className="shell">
        <div className={film ? "grid items-center gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(22rem,1.1fr)] lg:gap-14" : undefined}>
          <Reveal>
            <p className="eyebrow text-red">{copy.eyebrow}</p>
            <h2 id="closing-heading" className="display mt-6 max-w-[12ch]">
              {copy.headline}
            </h2>
            <p className="measure mt-6 text-paper-soft">{copy.body}</p>
            <div className="mt-10">
              <ArrowButton href="/book" variant="red">
                {copy.cta}
              </ArrowButton>
            </div>
          </Reveal>
          {film ? (
            <MediaFrame
              image="closingVisit"
              label={false}
              className="aspect-[4/5] min-h-[22rem] border border-white/25 lg:min-h-[32rem]"
              sizes="(min-width: 1024px) 48vw, 100vw"
            />
          ) : null}
        </div>
      </div>
    </section>
  );
}
