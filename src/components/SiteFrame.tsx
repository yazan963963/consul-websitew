"use client";
import { usePathname } from "next/navigation";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/getDictionary";
import Navbar from "./Navbar";
import Footer from "./Footer";
import MobileStoreNav from './MobileStoreNav';
import type { SiteSettings } from "@/lib/types";

export default function SiteFrame({children,locale,dict,siteSettings}:{children:React.ReactNode;locale:Locale;dict:Dictionary;siteSettings:SiteSettings}){
  const pathname=usePathname();
  const admin=pathname===`/${locale}/admin` || pathname.startsWith(`/${locale}/admin/`);
  if(admin) return children;
  return <div className="storefront-shell">
    <a href="#main-content" className="store-skip-link">{locale==='ar'?'انتقل إلى المحتوى':'Skip to content'}</a>
    <Navbar locale={locale} dict={dict} whatsapp={siteSettings.whatsapp}/>
    <main id="main-content" tabIndex={-1} className="storefront-main">{children}</main>
    <Footer locale={locale} dict={dict} settings={siteSettings}/><MobileStoreNav locale={locale}/>
  </div>;
}
