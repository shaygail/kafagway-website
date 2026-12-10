"use client";

import Image from "next/image";
import Link from "next/link";
import { useSite } from "@/components/site/SiteProvider";
import { cn } from "@/lib/cn";

export function Logo({ inverse = false }: { inverse?: boolean }) {
  const { clinic, assets } = useSite();
  const logo = assets.logo;
  return (
    <Link
      href="/"
      aria-label={`${clinic.name}, home`}
      className={cn("inline-flex items-center gap-3", inverse ? "text-paper" : "text-ink")}
    >
      <Image
        src={logo.src}
        alt=""
        width={logo.width}
        height={logo.height}
        unoptimized={logo.src.startsWith("/media")}
        className="h-12 w-12"
      />
      <span className="leading-none">
        <span className="block font-display text-[0.95rem] tracking-[0.16em]">KAFAGWAY</span>
        <span className="mt-1 block text-[0.62rem] font-semibold tracking-[0.22em] uppercase">Dental Center</span>
      </span>
    </Link>
  );
}
