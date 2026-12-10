import Image from 'next/image';
import Link from 'next/link';
import {ArrowUpLeft,ArrowUpRight,MapPin} from 'lucide-react';
import type {PublicCatalog} from '@/lib/public-catalog';
import type {Warehouse} from '@/lib/types';
import type {Locale} from '@/i18n/config';

export default function WarehouseShowcase({warehouses,catalogs,locale,compact=false}:{warehouses:Warehouse[];catalogs:PublicCatalog[];locale:Locale;compact?:boolean}){
  const ar=locale==='ar',Arrow=ar?ArrowUpLeft:ArrowUpRight;
  return <section className={compact?'py-12 md:py-20':'border-t border-(--color-line) py-16 md:py-24'}><div className="mx-auto max-w-7xl px-5 md:px-8"><div className="mb-9 flex flex-wrap items-end justify-between gap-5"><div><p className="section-kicker">OUR LOCATIONS</p><h2 className="mt-3 text-3xl font-medium md:text-4xl">{ar?'مجموعاتنا، حسب المستودع.':'Collections by location.'}</h2></div><Link href={`/${locale}/catalogs`} className="flex items-center gap-2 text-sm text-(--color-bone)">{ar?'استعرض كل الكتالوجات':'Browse all catalogs'}<Arrow size={16}/></Link></div>
    <div className={warehouses.length>3?"grid gap-5 md:grid-cols-2 xl:grid-cols-4":"grid gap-5 md:grid-cols-3"}>{warehouses.map((w,i)=>{const assigned=catalogs.filter(c=>c.warehouseIds.includes(w.id)),cover=assigned[0]?.coverUrl;return <Link key={w.id} href={`/${locale}/warehouses/${w.slug}`} className="collection-card group"><div className="flex items-center justify-between p-5"><span className="text-xs font-medium text-(--color-gold)">0{i+1}</span><MapPin size={17} className="text-(--color-smoke)"/></div><div className="px-5 pb-5"><h3 className="text-2xl font-medium">{ar?w.nameAr:w.nameEn}</h3><p className="mt-2 text-xs text-(--color-smoke)">{ar?w.cityAr:w.cityEn} <span className="mx-2">/</span>{assigned.length} {ar?'كتالوج':'catalogs'}</p></div><div className="relative mx-3 aspect-[16/8] overflow-hidden rounded-xl bg-[#f5f3ef]">{cover&&<Image src={cover} alt="" fill sizes="(max-width:768px) 90vw, 30vw" className="object-contain p-3 transition duration-500 group-hover:scale-[1.03]"/>}</div><div className="flex items-center justify-between p-5 text-xs text-(--color-bone)"><span>{ar?'دخول المستودع':'Enter warehouse'}</span><Arrow size={18} className="text-(--color-gold)"/></div></Link>;})}</div>
    </div></section>;
}
