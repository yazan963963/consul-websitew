import Image from 'next/image';
import Link from 'next/link';
import {ArrowUpLeft,ArrowUpRight,ArrowDown,MapPin,MoveUpRight} from 'lucide-react';
import type {Dictionary} from '@/i18n/getDictionary';
import type {Locale} from '@/i18n/config';
import type {Warehouse} from '@/lib/types';
import type {PublicCatalog} from '@/lib/public-catalog';

export default function Hero({dict,locale,catalogs,description,warehouses}:{dict:Dictionary;locale:Locale;catalogs:PublicCatalog[];totalProducts:number;description?:string;warehouses:Warehouse[]}){
  const ar=locale==='ar',Arrow=ar?ArrowUpLeft:ArrowUpRight;
  const featured=catalogs.find(c=>c.featured)??catalogs[0];
  const extras=catalogs.filter(c=>c.id!==featured?.id&&c.coverUrl!==featured?.coverUrl).slice(0,2);
  const imageCount=catalogs.reduce((n,c)=>n+c.images.length,0);
  return <section className="store-hero relative isolate overflow-hidden border-b border-(--color-line)">
    <div className="store-hero-orbit pointer-events-none absolute -end-32 top-12 -z-10 size-[46rem] rounded-full border border-(--color-gold)/10" aria-hidden="true"/>
    <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-10 pt-10 md:px-8 md:pb-14 md:pt-16 lg:min-h-[670px] lg:grid-cols-[1fr_1.08fr] lg:gap-14">
      <div><p className="section-kicker"><span className="size-1.5 rounded-full bg-(--color-gold)"/>CONSUL / THE COLLECTIONS</p><p className="mt-7 text-xs tracking-wide text-(--color-bone)">{ar?'حقائب السفر · مكتبة الجملة':'LUGGAGE COLLECTIONS · WHOLESALE'}</p><h1 className="mt-4 max-w-xl text-balance text-[clamp(2.8rem,5vw,5.1rem)] font-medium leading-[1.15] tracking-tight">{dict.hero.title}</h1>{description&&<p className="mt-6 max-w-lg text-base leading-8 text-(--color-bone)">{description}</p>}
        <div className="mt-8 flex flex-wrap gap-3"><Link href="#catalogs" className="store-button">{ar?'تصفّح أقسام الحقائب':'Explore bag collections'}<Arrow size={18}/></Link><Link href="#warehouses" className="store-button-secondary">{ar?'اختر مستودعك':'Choose your warehouse'}<ArrowDown size={16}/></Link></div>
        <div className="mt-9 grid max-w-md grid-cols-3 gap-4 border-t border-(--color-line) pt-5">{[[catalogs.length,ar?'قسم / كتالوج':'collections'],[imageCount,ar?'صورة كتالوج':'catalog images'],[warehouses.length,ar?'مستودع':'warehouses']].map(([number,label])=><div key={label}><p className="text-2xl font-medium tabular-nums text-(--color-gold)">{number}</p><p className="mt-1 text-[11px] text-(--color-smoke)">{label}</p></div>)}</div>
      </div>
      {featured&&<div className="relative"><div className="pointer-events-none absolute -inset-3 rounded-[2rem] border border-(--color-gold)/15 sm:-inset-4" aria-hidden="true"/><div className="overflow-hidden rounded-2xl border border-(--color-line) bg-(--color-surface) shadow-[0_24px_80px_#00000020]"><div className="flex items-center justify-between border-b border-(--color-line) px-5 py-4 text-[10px] tracking-[.16em] text-(--color-bone)"><span>THE CONSUL EDIT</span><span className="flex items-center gap-2"><span className="size-1 rounded-full bg-(--color-gold)"/>{ar?'من مكتبة الشركة':'FROM OUR LIBRARY'}</span></div><Link href={'/'+locale+'/catalog/'+featured.slug} className="relative block aspect-[16/10] bg-[#f4f2ed]"><Image src={featured.coverUrl} alt={ar?featured.nameAr:featured.nameEn} fill priority sizes="(max-width:1024px) 92vw, 600px" className="object-contain p-3 sm:p-5"/></Link><Link href={'/'+locale+'/catalog/'+featured.slug} className="group flex items-center justify-between gap-4 p-5"><div><p className="text-[10px] uppercase tracking-[.18em] text-(--color-gold)">FEATURED COLLECTION</p><p className="mt-2 text-lg font-medium">{ar?featured.nameAr:featured.nameEn}</p></div><span className="grid size-11 shrink-0 place-items-center rounded-full border border-(--color-gold)/35 text-(--color-gold) transition group-hover:bg-(--color-gold) group-hover:text-(--color-ink)"><Arrow size={18}/></span></Link></div>
        {extras.length>0&&<div className="mt-4 grid grid-cols-2 gap-3">{extras.map(c=><Link key={c.id} href={'/'+locale+'/catalog/'+c.slug} className="group flex min-w-0 items-center gap-3 rounded-xl border border-(--color-line) bg-(--color-surface) p-2.5"><span className="relative block size-14 shrink-0 overflow-hidden rounded-md bg-[#f4f2ed]"><Image src={c.coverUrl} alt="" fill sizes="56px" className="object-contain p-1"/></span><span className="line-clamp-2 text-xs leading-5 text-(--color-bone) group-hover:text-(--color-gold)">{ar?c.nameAr:c.nameEn}</span><MoveUpRight size={13} className="ms-auto shrink-0 text-(--color-gold)"/></Link>)}</div>}
      </div>}
    </div>
    <div className="border-t border-(--color-line) bg-(--color-surface)/50"><nav aria-label={ar?'دخول سريع للمستودعات':'Quick warehouse links'} className="mx-auto flex max-w-7xl items-center gap-4 overflow-x-auto px-5 py-4 md:px-8"><span className="flex shrink-0 items-center gap-2 text-[11px] text-(--color-smoke)"><MapPin size={13}/>{ar?'المستودعات':'LOCATIONS'}</span>{warehouses.map(w=><Link key={w.id} href={'/'+locale+'/warehouses/'+w.slug} className="shrink-0 rounded-full border border-(--color-line) px-4 py-2 text-xs text-(--color-bone) transition hover:border-(--color-gold)/50 hover:text-(--color-gold)">{ar?w.cityAr:w.cityEn}</Link>)}</nav></div>
  </section>;
}
