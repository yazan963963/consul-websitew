import Image from 'next/image';
import Link from 'next/link';
import {ArrowUpLeft,ArrowUpRight,ArrowDown,BookOpen} from 'lucide-react';
import type {Dictionary} from '@/i18n/getDictionary';
import type {Locale} from '@/i18n/config';
import type {Warehouse} from '@/lib/types';
import type {PublicCatalog} from '@/lib/public-catalog';

export default function Hero({dict,locale,catalogs,description,warehouses}:{dict:Dictionary;locale:Locale;catalogs:PublicCatalog[];totalProducts:number;description?:string;warehouses:Warehouse[]}){
  const ar=locale==='ar',Arrow=ar?ArrowUpLeft:ArrowUpRight;
  const featured=catalogs.find(c=>c.slug==='makkah-absfiber-3-pcs-4-sw')??catalogs[0];
  return <section className="collection-hero">
    <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-14 md:px-8 md:py-20 lg:grid-cols-2 lg:gap-20">
      <div><div className="section-kicker"><span className="h-px w-9 bg-(--color-gold)"/>CONSUL COLLECTIONS</div>
        <p className="mt-6 text-sm text-(--color-bone)">{ar?'مكتبة الحقائب · البيع بالجملة':'The luggage library · Wholesale'}</p>
        <h1 className="mt-4 max-w-xl font-(family-name:--font-display) text-[clamp(2.6rem,4.6vw,4.6rem)] font-medium leading-[1.15] tracking-tight">{dict.hero.title}</h1>
        {description&&<p className="mt-5 max-w-lg text-base leading-8 text-(--color-bone)">{description}</p>}
        <div className="mt-9 flex flex-wrap gap-3"><Link href={`/${locale}/catalogs`} className="store-button">{ar?'اكتشف المجموعات':'Explore collections'}<Arrow size={18}/></Link><Link href={`/${locale}/warehouses`} className="store-button-secondary">{ar?'اختر المستودع':'Choose warehouse'}<ArrowDown size={16}/></Link></div>
        <div className="mt-12 flex flex-wrap gap-x-8 gap-y-4 border-t border-(--color-line) pt-6 text-xs text-(--color-bone)">{warehouses.map(w=><Link key={w.id} href={`/${locale}/warehouses/${w.slug}`}>{ar?w.cityAr:w.cityEn}</Link>)}<span className="ms-auto text-(--color-gold)">{catalogs.length} {ar?'كتالوج':'catalogs'}</span></div>
      </div>
      {featured&&<div className="collection-feature"><div className="flex items-center justify-between px-5 py-4 text-[10px] uppercase tracking-[.18em] text-(--color-bone)"><span>THE COLLECTION EDIT</span><BookOpen size={15}/></div><Link href={`/${locale}/catalog/${featured.slug}`} className="relative block aspect-[16/11] bg-[#f5f3ef]"><Image src={featured.coverUrl} alt={ar?featured.nameAr:featured.nameEn} fill priority sizes="(max-width:1024px) 95vw, 560px" className="object-contain p-4 sm:p-6"/></Link><div className="flex items-center justify-between gap-5 p-5"><div><p className="text-[10px] uppercase tracking-[.2em] text-(--color-gold)">CONSUL / 01</p><p className="mt-2 text-lg font-medium">{ar?featured.nameAr:featured.nameEn}</p></div><Link href={`/${locale}/catalog/${featured.slug}`} aria-label={ar?'افتح المجموعة':'Open collection'} className="grid size-11 shrink-0 place-items-center rounded-full border border-(--color-line) text-(--color-gold)"><Arrow size={19}/></Link></div></div>}
    </div>
  </section>;
}
