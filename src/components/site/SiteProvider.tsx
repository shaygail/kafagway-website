"use client";

import { createContext, useContext } from "react";
import { defaultDocument, toPublic, type PublicSite } from "@/content/site-document";

const SiteContext = createContext<PublicSite>(toPublic(defaultDocument(), new Set()));

export function SiteProvider({ value, children }: { value: PublicSite; children: React.ReactNode }) {
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite(): PublicSite {
  return useContext(SiteContext);
}
