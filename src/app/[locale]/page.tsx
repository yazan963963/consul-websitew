import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpLeft, ArrowUpRight, MapPin } from 'lucide-react';
import { toPublicCatalog } from '@/lib/public-catalog';
import type { Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n/getDictionary';
import { getCatalogs, getSiteSettings, getWarehouses } from '@/lib/data';
import Hero from '@/components/Hero';
import CatalogGrid from '@/components/CatalogGrid';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return locale === 'ar'
    ? { title: 'حقائب سفر وشنط بالجملة', description: 'تصفّح كتالوجات حقائب CONSUL حسب المجموعة أو المستودع، وشاهد الموديلات والألوان والمقاسات.' }
    : { title: 'Wholesale Travel Luggage & Bags', description: 'Browse CONSUL luggage collections by category or warehouse, and explore models, colors and sizes.' };
}

export default async function HomePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const [dict, catalogs, settings, warehouses] = await Promise.all([
    getDictionary(locale), getCatalogs(), getSiteSettings(), getWarehouses(),
  ]);
  const publicCatalogs = catalogs.map(toPublicCatalog);
  const withCover = publicCatalogs.filter(c => c.coverUrl !== '/brand/consul-logo-transparent.png');
  const featured = withCover.find(c => c.featured) ?? withCover[0];
  const ar = locale === 'ar';
  const Arrow = ar ? ArrowUpLeft : ArrowUpRight;

  return <>
    <Hero locale={locale} featured={featured} hasWarehouses={warehouses.length > 0} description={ar ? settings.heroDescriptionAr : settings.heroDescriptionEn} />
    {warehouses.length > 0 && <section id="warehouses" aria-labelledby="home-warehouses-title" className="scroll-mt-32 border-b border-(--color-line) bg-(--color-surface)/40">
      <div className="mx-auto max-w-7xl px-5 py-7 md:px-8 md:py-9">
        <h2 id="home-warehouses-title" className="mb-3 text-xl font-semibold">{ar ? 'تصفّح حسب المستودع' : 'Browse by warehouse'}</h2>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
          {warehouses.map(warehouse => <li key={warehouse.id} className="min-w-0">
            <Link href={`/${locale}/warehouses/${warehouse.slug}`} className="home-warehouse-link flex h-full min-h-14 items-center gap-2 rounded-xl border border-(--color-line) bg-(--color-surface) px-3 py-3 text-sm font-medium sm:px-4">
              <MapPin size={17} aria-hidden="true" className="shrink-0 text-(--color-gold)" />
              <span className="min-w-0 break-words">{ar ? warehouse.cityAr || warehouse.nameAr : warehouse.cityEn || warehouse.nameEn}</span>
              <Arrow size={14} aria-hidden="true" className="ms-auto shrink-0 text-(--color-gold)" />
            </Link>
          </li>)}
        </ul>
      </div>
    </section>}
    <CatalogGrid catalogs={publicCatalogs} categories={[]} warehouses={warehouses} locale={locale} dict={dict} home hideCategories title={ar ? 'أقسام الحقائب' : 'Bag collections'} />
  </>;
}
