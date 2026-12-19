import Image from 'next/image';
import Link from 'next/link';
import {ArrowUpLeft,ArrowUpRight,Images} from 'lucide-react';
import type {PublicCatalog} from '@/lib/public-catalog';
import type {Locale} from '@/i18n/config';
import type {Dictionary} from '@/i18n/getDictionary';

export default function CatalogCard({catalog,locale,dict,priority=false,layout='grid',locations=[],compact=false}:{catalog:PublicCatalog;locale:Locale;dict:Dictionary;priority?:boolean;layout?:'grid'|'list';locations?:string[];compact?:boolean}){
  const ar=locale==='ar',Arrow=ar?ArrowUpLeft:ArrowUpRight;
  const compactGrid=compact&&layout==='grid';
  return <Link href={'/'+locale+'/catalog/'+catalog.slug} prefetch={compact?false:undefined} className={'collection-card group min-w-0 '+(layout==='list'?'grid grid-cols-[minmax(80px,32%)_minmax(0,1fr)] sm:grid-cols-[220px_1fr]':'')}>
    <div className={'relative overflow-hidden bg-[#f4f2ed] '+(layout==='list'?'min-h-28 sm:min-h-52':'aspect-[16/11]')}>
      <Image src={catalog.coverUrl} alt="" fill loading={priority?'eager':'lazy'} fetchPriority={priority?'high':undefined} sizes={layout==='list'?'(max-width:639px) 32vw, 220px':`(max-width:639px) ${compactGrid?'46vw':'94vw'}, (max-width:1023px) 47vw, 400px`} className={compactGrid?'object-contain p-1.5 sm:p-3':'object-contain p-3'}/>
      {catalog.isNew&&<span className="absolute start-3 top-3 rounded-full border border-[#d2b17a]/35 bg-[#111315] px-3 py-1 text-[10px] text-[#e0c390]">{dict.catalog.new}</span>}
      {catalog.images.length > 0 && <span className="absolute bottom-2 end-2 flex items-center gap-1 rounded-full border border-[#efcb94]/45 bg-[#151515] px-2 py-1 text-[10px] text-[#efcb94] sm:bottom-3 sm:end-3"><Images size={12} aria-hidden="true"/>{catalog.images.length} {ar?'صورة':'images'}</span>}
    </div>
    <div className={'flex min-w-0 flex-col '+(compact?'p-3 sm:p-5':'p-5')}><p className={compactGrid?'hidden text-[9px] uppercase tracking-[.2em] text-(--color-gold) sm:block':'text-[9px] uppercase tracking-[.2em] text-(--color-gold)'}>CONSUL / COLLECTION</p><h3 dir="auto" className={compact?'mt-1 break-words text-sm font-semibold text-(--color-ivory) sm:mt-3 sm:text-lg':'mt-3 break-words text-lg font-medium leading-7 text-(--color-ivory)'}>{ar?catalog.nameAr:catalog.nameEn}</h3>{locations.length>0&&<p className="mt-2 line-clamp-1 text-[11px] text-(--color-smoke)">{locations.join(' · ')}</p>}<div className={compact?'mt-auto pt-2 sm:pt-5':'mt-auto pt-5'}><div className="flex items-center justify-between gap-2 border-t border-(--color-line) pt-2 text-xs sm:pt-4"><span className="text-(--color-gold)">{ar?(compact?'فتح الكتالوج':'شوف المنتجات والألوان'):dict.catalog.view}</span><span className="grid size-7 shrink-0 place-items-center rounded-full border border-(--color-line) text-(--color-gold) sm:size-8"><Arrow size={15} aria-hidden="true"/></span></div></div></div>
  </Link>;
}
