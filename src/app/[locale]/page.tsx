import { toPublicCatalog } from "@/lib/public-catalog";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/getDictionary";
import { getCatalogs, getSiteSettings, getWarehouses } from "@/lib/data";
import Hero from "@/components/Hero";
import WarehouseShowcase from "@/components/WarehouseShowcase";
import CatalogGrid from '@/components/CatalogGrid';
import Link from 'next/link';
import {ArrowUpLeft,ArrowUpRight,ShoppingBag,UserRound,ClipboardList} from 'lucide-react';

export default async function HomePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const dict = await getDictionary(locale);
  const [catalogs, settings, warehouses] = await Promise.all([
    getCatalogs(),
    getSiteSettings(),
    getWarehouses(),
  ]);
  const publicCatalogs=catalogs.map(toPublicCatalog),ar=locale==='ar',Arrow=ar?ArrowUpLeft:ArrowUpRight;

  return (
    <>
      <Hero warehouses={warehouses} dict={dict} locale={locale} catalogs={publicCatalogs} totalProducts={catalogs.reduce((sum, catalog) => sum + catalog.productCount, 0)} description={locale === "ar" ? settings.heroDescriptionAr : settings.heroDescriptionEn} />
      <CatalogGrid catalogs={publicCatalogs} categories={[]} warehouses={warehouses} locale={locale} dict={dict} home hideCategories title={ar?'أقسام الحقائب':'Bag collections'}/>
      <WarehouseShowcase warehouses={warehouses} catalogs={publicCatalogs} locale={locale} />
      <section className="border-t border-(--color-line) px-5 py-12 md:px-8 md:py-16"><div className="mx-auto max-w-7xl"><p className="section-kicker">YOUR WHOLESALE WORKSPACE</p><div className="mt-6 grid gap-4 md:grid-cols-3">{[{href:'account/register',title:ar?'حساب الجملة':'Wholesale account',label:ar?'سجّل منشأتك':'Register your business',Icon:UserRound},{href:'cart',title:ar?'سلة طلبك':'Your order cart',label:ar?'راجع الألوان والكميات':'Review colors & quantities',Icon:ShoppingBag},{href:'account/orders',title:ar?'متابعة الطلبات':'Track your requests',label:ar?'طلباتك وحالاتها':'Your requests & status',Icon:ClipboardList}].map(({href,title,label,Icon})=><Link key={href} href={'/'+locale+'/'+href} className="group rounded-2xl border border-(--color-line) bg-(--color-surface) p-6"><div className="flex items-center justify-between"><Icon size={21} strokeWidth={1.5} className="text-(--color-gold)"/><Arrow size={17} className="text-(--color-gold) transition-transform group-hover:-translate-y-1"/></div><h2 className="mt-7 text-lg font-medium">{title}</h2><p className="mt-2 text-xs text-(--color-smoke)">{label}</p></Link>)}</div></div></section>
    </>
  );
}
