import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, ArrowUpLeft, ArrowUpRight, MapPin } from 'lucide-react';
import type { Locale } from '@/i18n/config';
import type { PublicCatalog } from '@/lib/public-catalog';
import styles from './Hero.module.css';

export default function Hero({ locale, featured, description, hasWarehouses }: {
  locale: Locale;
  featured?: PublicCatalog;
  description?: string;
  hasWarehouses: boolean;
}) {
  const ar = locale === 'ar';
  const Arrow = ar ? ArrowUpLeft : ArrowUpRight;
  const collection = featured && (ar ? featured.nameAr : featured.nameEn || featured.nameAr);

  return <section className={styles.hero} aria-labelledby="home-title">
    <div className={styles.inner}>
      <div className={styles.copy}>
        <p className={styles.kicker}>{ar ? 'CONSUL · كتالوج الجملة' : 'CONSUL · WHOLESALE CATALOG'}</p>
        <h1 id="home-title" className={styles.title}>
          {ar ? 'حقائب لكل رحلة' : 'Bags for every journey'}
          <span>{ar ? 'بالجملة' : 'Available wholesale'}</span>
        </h1>
        <p className={styles.description}>{description?.trim() || (ar ? 'اكتشف مجموعات حقائب السفر والشنط، وتصفّح الموديلات حسب القسم أو المستودع.' : 'Explore our luggage and bag collections by category or warehouse.')}</p>
        <div className={styles.actions}>
          <a href="#catalogs" className={styles.primary}>{ar ? 'تصفّح الأقسام' : 'Browse collections'}<ArrowDown size={17} aria-hidden="true" /></a>
          {hasWarehouses && <a href="#warehouses" className={styles.secondary}><MapPin size={17} aria-hidden="true" />{ar ? 'اختر مستودعك' : 'Choose a warehouse'}</a>}
        </div>
      </div>
      <div className={styles.visual}>
        <div className={styles.photo}>
          <Image src="/brand/consul-home-black-gold.webp" alt="" fill loading="eager" fetchPriority="high" sizes="(max-width: 767px) 92vw, (max-width: 1279px) 52vw, 650px" className={styles.image} />
        </div>
        {featured && <Link href={`/${locale}/catalog/${featured.slug}`} className={styles.featured}>
          <span className="min-w-0">
            <span className={styles.featuredLabel}>{ar ? 'مختارة من الكتالوج' : 'Featured collection'}</span>
            <span className="block break-words" dir="auto">{collection}</span>
          </span>
          <Arrow size={19} aria-hidden="true" className="shrink-0" />
        </Link>}
      </div>
    </div>
  </section>;
}
