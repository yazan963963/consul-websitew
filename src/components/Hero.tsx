import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, ArrowUpLeft, ArrowUpRight, MapPin } from 'lucide-react';
import type { Locale } from '@/i18n/config';
import type { PublicCatalog } from '@/lib/public-catalog';

export default function Hero({ locale, featured, description, hasWarehouses }: {
  locale: Locale;
  featured?: PublicCatalog;
  description?: string;
  hasWarehouses: boolean;
}) {
  const ar = locale === 'ar';
  const Arrow = ar ? ArrowUpLeft : ArrowUpRight;
  const collection = featured && (ar ? featured.nameAr : featured.nameEn || featured.nameAr);

  return <section className="store-hero border-b border-(--color-line)" aria-labelledby="home-title">
    <div className={`mx-auto grid max-w-7xl items-center gap-8 px-5 py-8 sm:py-12 md:px-8 lg:gap-14 lg:py-16 ${featured ? 'lg:grid-cols-[1fr_1fr]' : ''}`}>
      <div className="min-w-0">
        <p className="section-kicker"><span aria-hidden="true" className="size-1.5 rounded-full bg-(--color-gold)" />{ar ? 'CONSUL · مكتبة الجملة' : 'CONSUL · WHOLESALE CATALOG'}</p>
        <h1 id="home-title" className="mt-4 max-w-xl text-balance text-[clamp(2.1rem,5vw,4.35rem)] font-semibold leading-tight">{ar ? 'حقائب سفر وشنط بالجملة' : 'Travel luggage & bags, wholesale'}</h1>
        <p className="mt-4 max-w-lg text-sm leading-7 text-(--color-bone) sm:text-base sm:leading-8">{description?.trim() || (ar ? 'تصفّح مجموعات CONSUL، أو اختر مستودعك لتشوف الأقسام المرتبطة فيه.' : 'Browse the CONSUL collections or choose a warehouse to see its catalog.')}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href="#catalogs" className="store-button">{ar ? 'تصفّح الأقسام' : 'Browse collections'}<ArrowDown size={16} aria-hidden="true" /></a>
          {hasWarehouses && <a href="#warehouses" className="store-button-secondary"><MapPin size={16} aria-hidden="true" />{ar ? 'اختر مستودعك' : 'Choose a warehouse'}</a>}
        </div>
      </div>
      {featured && <Link href={`/${locale}/catalog/${featured.slug}`} className="collection-card group min-w-0">
        <div className="relative aspect-[16/9] bg-[#f4f2ed]">
          <Image src={featured.coverUrl} alt="" fill preload sizes="(max-width:1023px) 94vw, 570px" className="object-contain p-3 sm:p-5" />
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-(--color-line) p-4 sm:p-5">
          <div className="min-w-0">
            <p className="text-xs text-(--color-gold)">{ar ? 'مختارة من المكتبة' : 'From the catalog'}</p>
            <p className="mt-1 break-words text-base font-medium" dir="auto">{collection}</p>
          </div>
          <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full border border-(--color-line) text-(--color-gold)"><Arrow size={18} /></span>
        </div>
      </Link>}
    </div>
  </section>;
}
