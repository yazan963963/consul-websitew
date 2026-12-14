import Image from 'next/image';
import Link from 'next/link';
import {ArrowUpLeft,ArrowUpRight,MapPin,Warehouse} from 'lucide-react';
import type {PublicCatalog} from '@/lib/public-catalog';
import type {Warehouse as WarehouseType} from '@/lib/types';
import type {Locale} from '@/i18n/config';

export default function WarehouseShowcase({warehouses,catalogs,locale,compact=false}:{warehouses:WarehouseType[];catalogs:PublicCatalog[];locale:Locale;compact?:boolean}){
  const ar=locale==='ar',Arrow=ar?ArrowUpLeft:ArrowUpRight;
  return <section id="warehouses" className={'scroll-mt-32 '+(compact?'py-10 md:py-16':'border-t border-(--color-line) py-12 md:py-20')}><div className="mx-auto max-w-7xl px-5 md:px-8"><div className="mb-8 flex flex-wrap items-end justify-between gap-5"><div><p className="section-kicker">FIND YOUR LOCATION</p><h2 className="mt-3 text-3xl font-medium md:text-4xl">{ar?'كل مستودع. مجموعاته.':'Every location. Its collections.'}</h2></div><Link href={'/'+locale+'/catalogs'} className="flex items-center gap-2 text-xs text-(--color-bone)">{ar?'كل أقسام الحقائب':'All bag collections'}<Arrow size={15}/></Link></div>
      <div className="grid gap-5 lg:grid-cols-2">{warehouses.map((w,index)=>{
        const assigned=catalogs.filter(c=>c.warehouseIds.includes(w.id)),cover=assigned[0]?.coverUrl;
        return <Link key={w.id} href={'/'+locale+'/warehouses/'+w.slug} className="warehouse-editorial group relative grid overflow-hidden rounded-2xl border border-(--color-line) bg-(--color-surface) sm:grid-cols-[1fr_.85fr]"><div className="relative flex min-h-56 flex-col justify-between p-6 sm:p-7"><div className="flex items-center justify-between"><span className="font-mono text-[11px] text-(--color-gold)">{String(index+1).padStart(2,'0')} / LOCATION</span><MapPin size={16} className="text-(--color-gold)"/></div><div className="my-7"><h3 className="text-2xl font-medium">{ar?w.nameAr:w.nameEn}</h3><p className="mt-3 flex items-center gap-2 text-xs text-(--color-smoke)">{ar?w.cityAr:w.cityEn}<span className="size-1 rounded-full bg-(--color-line)"/>{assigned.length} {ar?'قسم / كتالوج':'collections'}</p></div><div className="flex items-center justify-between text-xs"><span className="text-(--color-bone)">{ar?'استعرض أقسام المستودع':'Explore this location'}</span><Arrow size={19} className="text-(--color-gold) transition-transform group-hover:-translate-y-1"/></div></div><div className="relative mx-3 mb-3 min-h-48 overflow-hidden rounded-xl bg-[#f4f2ed] sm:ms-0 sm:me-3 sm:mb-3 sm:mt-3">{cover?<Image src={cover} alt="" fill sizes="(max-width:640px) 90vw, (max-width:1024px) 45vw, 280px" className="object-contain p-3 transition-transform duration-500 group-hover:scale-[1.025]"/>:<div className="grid h-full min-h-48 place-items-center text-[#9a8058]"><Warehouse size={42} strokeWidth={1}/></div>}</div></Link>;
      })}</div>
    </div></section>;
}
