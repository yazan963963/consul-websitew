import Image from 'next/image';
import Link from 'next/link';
import {ArrowUpLeft,ArrowUpRight,Images} from 'lucide-react';
import type {PublicCatalog} from '@/lib/public-catalog';
import type {Locale} from '@/i18n/config';
import type {Dictionary} from '@/i18n/getDictionary';

export default function CatalogCard({catalog,locale,dict,priority=false}:{catalog:PublicCatalog;locale:Locale;dict:Dictionary;priority?:boolean}){
  const ar=locale==='ar',Arrow=ar?ArrowUpLeft:ArrowUpRight;
  return <Link href={`/${locale}/catalog/${catalog.slug}`} className="collection-card group">
    <div className="relative aspect-[16/11] overflow-hidden bg-[#f5f3ef]">
      <Image src={catalog.coverUrl} alt={ar?catalog.nameAr:catalog.nameEn} fill priority={priority} sizes="(max-width:640px) 95vw, (max-width:1024px) 48vw, 31vw" className="object-contain p-3 transition-transform duration-500 group-hover:scale-[1.025]"/>
      {catalog.isNew&&<span className="absolute start-3 top-3 rounded-md bg-[#17211e] px-3 py-1 text-[10px] text-[#f3f0e8]">{dict.catalog.new}</span>}
    </div>
    <div className="p-5"><div className="mb-3 flex items-center justify-between text-[10px] uppercase tracking-[.12em] text-(--color-smoke)"><span>CONSUL COLLECTION</span><span className="flex items-center gap-1.5 tracking-normal"><Images size={12}/>{catalog.images.length} {ar?'صورة':'images'}</span></div><h3 className="min-h-14 text-lg font-medium leading-7 text-(--color-ivory)">{ar?catalog.nameAr:catalog.nameEn}</h3><div className="mt-4 flex items-center justify-between border-t border-(--color-line) pt-4 text-xs"><span className="text-(--color-bone)">{dict.catalog.view}</span><Arrow size={18} className="text-(--color-gold) transition-transform group-hover:-translate-y-0.5"/></div></div>
  </Link>;
}
