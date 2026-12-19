import type { Metadata, Viewport } from "next";
import "@fontsource/fraunces/latin-400.css";
import "@fontsource/fraunces/latin-500.css";
import "@fontsource/fraunces/latin-600.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import "@fontsource/tajawal/arabic-400.css";
import "@fontsource/tajawal/arabic-500.css";
import "@fontsource/tajawal/arabic-700.css";
import "../globals.css";
import { locales, localeMeta, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/getDictionary";
import ThemeProvider from "@/components/ThemeProvider";
import SiteFrame from "@/components/SiteFrame";
import RegisterSW from "@/components/RegisterSW";
import { getSiteSettings } from "@/lib/data";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const currentLocale = locale as Locale;

  const dict = await getDictionary(currentLocale);
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: `${dict.brand.name} — ${dict.brand.tagline}`,
      template: `%s — CONSUL`,
    },
    description: dict.brand.tagline,
    manifest: "/manifest.json",
    icons: {
      icon: [{url:"/brand/consul-logo-transparent.png",type:"image/png"}],
      apple: [{url:"/brand/consul-logo-transparent.png",type:"image/png"}],
    },
    alternates: {
      canonical: `/${currentLocale}`,
      languages: {
        ar: "/ar",
        en: "/en",
      },
    },
    openGraph: {
      title: dict.brand.name,
      description: dict.brand.tagline,
      locale: currentLocale === "ar" ? "ar_SA" : "en_US",
      type: "website",
      images: [{url:"/brand/consul-logo-transparent.png",width:898,height:602,alt:"CONSUL"}],
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#0a0a09",
  width: "device-width",
  initialScale: 1,
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const currentLocale = locale as Locale;

  const [dict, siteSettings] = await Promise.all([getDictionary(currentLocale), getSiteSettings()]);
  const dir = localeMeta[currentLocale].dir;

  return (
    <html
      lang={currentLocale}
      dir={dir}
      suppressHydrationWarning
    >
      <body>
        <ThemeProvider>
          <RegisterSW />
          <SiteFrame locale={currentLocale} dict={dict} siteSettings={siteSettings}>{children}</SiteFrame>
        </ThemeProvider>
      </body>
    </html>
  );
}
