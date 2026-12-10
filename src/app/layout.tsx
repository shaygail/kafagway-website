import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { BookingBar } from "@/components/layout/BookingBar";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { HeaderSpacer } from "@/components/layout/HeaderSpacer";
import { MenuProvider } from "@/components/layout/MenuContext";
import { ScrollProgress } from "@/components/ui/ScrollProgress";
import { SiteProvider } from "@/components/site/SiteProvider";
import { siteConfig } from "@/config/site";
import { getSite } from "@/lib/site";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  return {
    metadataBase: new URL(siteConfig.url),
    title: {
      default: site.clinic.name,
      template: `%s · ${site.clinic.name}`,
    },
    description: site.seo.home.description,
    applicationName: site.clinic.name,
    openGraph: {
      type: "website",
      locale: siteConfig.locale,
      siteName: site.clinic.name,
    },
    robots: { index: true, follow: true },
  };
}

export const viewport: Viewport = {
  themeColor: "#171717",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const site = await getSite();
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${GeistSans.variable} h-full antialiased`}>
      <body className={`${GeistSans.className} min-h-full bg-paper text-ink`}>
        <SiteProvider value={site}>
          <MenuProvider>
            <ScrollProgress />
            <a className="skip" href="#content">
              Skip to content
            </a>
            <Header />
            <HeaderSpacer />
            <main id="content">{children}</main>
            <Footer />
            <BookingBar />
          </MenuProvider>
        </SiteProvider>
      </body>
    </html>
  );
}
