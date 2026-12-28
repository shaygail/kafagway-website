"use client";

import Image from "next/image";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { Asset } from "@/content/assets";
import { cn } from "@/lib/cn";

const PHONE = "(max-width: 767px)";

const StageContext = createContext<React.RefObject<HTMLDivElement | null> | null>(null);

/**
 * Holds its children on screen while the page scrolls past, so a ScrollVideo inside
 * has distance to play over. With reduced motion there is no hold and no extra height.
 */
export function ScrollStage({ children }: { children: React.ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);

  return (
    <StageContext value={stage}>
      <div ref={stage} className="bg-ink">
        <div className="top-0 motion-safe:sticky">{children}</div>
        <div data-travel aria-hidden className="h-[200svh] motion-reduce:hidden" />
      </div>
    </StageContext>
  );
}

/** A silent video whose position follows the scroll through the surrounding ScrollStage. */
export function ScrollVideo({ asset }: { asset: Asset }) {
  const { src, phoneSrc, poster, alt } = asset;
  const stage = useContext(StageContext);
  const streamed = useRef<HTMLVideoElement>(null);
  const local = useRef<HTMLVideoElement>(null);
  const [localSrc, setLocalSrc] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  // Seeking over the network stalls. Fetch the file once, then seek in memory.
  // If this fails, the streamed copy keeps following the scroll.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const abort = new AbortController();
    let url: string | null = null;
    fetch(phoneSrc && window.matchMedia(PHONE).matches ? phoneSrc : src, { signal: abort.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Video unavailable");
        return response.blob();
      })
      .then((blob) => {
        if (abort.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setLocalSrc(url);
      })
      .catch(() => {});
    return () => {
      abort.abort();
      if (url) URL.revokeObjectURL(url);
      setLocalSrc(null);
      setReady(false);
    };
  }, [src, phoneSrc]);

  useEffect(() => {
    const track = stage?.current;
    const video = ready ? local.current : streamed.current;
    if (!track || !video) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let position = video.currentTime;

    const tick = () => {
      frame = 0;
      if (motion.matches || !Number.isFinite(video.duration)) return;
      const distance = track.querySelector<HTMLElement>("[data-travel]")?.offsetHeight;
      if (!distance) return;
      const progress = Math.min(1, Math.max(0, -track.getBoundingClientRect().top / distance));
      // Stop just short of the end: some browsers show a blank frame at the exact duration.
      const target = progress * Math.max(0, video.duration - 0.05);
      const gap = target - position;
      const settled = Math.abs(gap) < 0.01;
      position = settled ? target : position + gap * 0.2;
      const due = Math.abs(video.currentTime - position) > 0.005;
      if (due && !video.seeking) video.currentTime = position;
      if (!settled || (due && video.seeking)) frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    wake();
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    video.addEventListener("loadedmetadata", wake);
    video.addEventListener("seeked", wake);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
      video.removeEventListener("loadedmetadata", wake);
      video.removeEventListener("seeked", wake);
    };
  }, [stage, ready]);

  // iOS paints seeked frames only after a video has played once.
  const prime = async () => {
    const video = local.current;
    if (!video) return;
    try {
      await video.play();
    } catch {
      // Low Power Mode refuses playback. Seeking still works.
    }
    video.pause();
    video.currentTime = streamed.current?.currentTime ?? 0;
    setReady(true);
  };

  // Where the wide clip is cropped, keep the part the phone crop shows.
  const wide = phoneSrc ? "object-[65%_50%]" : "";
  const frameClass = cn("absolute inset-0 h-full w-full object-cover", wide, phoneSrc && "max-md:object-center");
  return (
    <>
      {poster ? <Image src={poster} alt="" fill priority sizes="100vw" className={cn("object-cover", wide)} /> : null}
      <video ref={streamed} className={frameClass} preload="metadata" muted playsInline aria-label={alt}>
        {phoneSrc ? <source src={`${phoneSrc}#t=0.001`} media={PHONE} /> : null}
        <source src={`${src}#t=0.001`} />
      </video>
      {localSrc ? (
        <video
          ref={local}
          src={localSrc}
          className={cn(frameClass, !ready && "opacity-0")}
          preload="auto"
          muted
          playsInline
          aria-hidden
          onLoadedData={prime}
        />
      ) : null}
    </>
  );
}
