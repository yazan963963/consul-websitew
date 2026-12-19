import Image from 'next/image';
import Link from 'next/link';
import {ArrowUpLeft,ArrowUpRight,Images} from 'lucide-react';
import type {PublicCatalog} from '@/lib/public-catalog';
import type {Locale} from '@/i18n/config';
import type {Dictionary} from '@/i18n/getDictionary';

export default function CatalogCard({catalog,locale,dict,priority=false,layout='grid',locations=[]}:{catalog:PublicCatalog;locale:Locale;dict:Dictionary;priority?:boolean;layout?:'grid'|'list';locations?:string[]}){
  const ar=locale==='ar',Arrow=ar?ArrowUpLeft:ArrowUpRight;
  return <Link href={'/'+locale+'/catalog/'+catalog.slug} className={'collection-card group '+(layout==='list'?'sm:grid sm:grid-cols-[220px_1fr]':'')}>
    <div className={'relative overflow-hidden bg-[#f4f2ed] '+(layout==='list'?'aspect-[16/10] sm:aspect-auto sm:min-h-52':'aspect-[16/11]')}>
      <Image src={catalog.coverUrl} alt={ar?catalog.nameAr:catalog.nameEn} fill priority={priority} sizes={layout==='list'?'(max-width:640px) 92vw, 220px':'(max-width:640px) 92vw, (max-width:1024px) 46vw, 380px'} className="object-contain p-3 transition-transform duration-500 group-hover:scale-[1.035]"/>
      {catalog.isNew&&<span className="absolute start-3 top-3 rounded-full border border-[#d2b17a]/35 bg-[#111315] px-3 py-1 text-[10px] text-[#e0c390]">{dict.catalog.new}</span>}
      {catalog.images.length > 0 && <span className="absolute bottom-3 end-3 flex items-center gap-1.5 rounded-full border border-black/5 bg-white/95 px-2.5 py-1.5 text-[10px] text-[#333]"><Images size={12} aria-hidden="true"/>{catalog.images.length} {ar?'صورة':'images'}</span>}
    </div>
    <div className="flex flex-col p-5"><p className="text-[9px] uppercase tracking-[.2em] text-(--color-gold)">CONSUL / COLLECTION</p><h3 className="mt-3 text-lg font-medium leading-7 text-(--color-ivory)">{ar?catalog.nameAr:catalog.nameEn}</h3>{locations.length>0&&<p className="mt-3 line-clamp-1 text-[11px] text-(--color-smoke)">{locations.join(' · ')}</p>}<div className="mt-auto pt-5"><div className="flex items-center justify-between border-t border-(--color-line) pt-4 text-xs"><span className="text-(--color-bone)">{ar?'شوف المنتجات والألوان':dict.catalog.view}</span><span className="grid size-8 place-items-center rounded-full border border-(--color-line) text-(--color-gold) transition group-hover:border-(--color-gold)/50 group-hover:bg-(--color-gold)/10"><Arrow size={16}/></span></div></div></div>
  </Link>;
}
