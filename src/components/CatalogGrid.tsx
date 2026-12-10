'use client';
import {useMemo,useState} from 'react';
import {Search,SlidersHorizontal,ChevronLeft,ChevronRight,X} from 'lucide-react';
import CatalogCard from './CatalogCard';
import type {PublicCatalog} from '@/lib/public-catalog';
import type {Category} from '@/lib/types';
import type {Locale} from '@/i18n/config';
import type {Dictionary} from '@/i18n/getDictionary';

export default function CatalogGrid({catalogs,categories,locale,dict,description,title,hideCategories=false}:{catalogs:PublicCatalog[];categories:Category[];locale:Locale;dict:Dictionary;description?:string;title?:string;hideCategories?:boolean}){
  const ar=locale==='ar';
  const [query,setQuery]=useState(''),[category,setCategory]=useState<string|null>(null),[page,setPage]=useState(1);
  const filtered=useMemo(()=>catalogs.filter(c=>([c.nameAr,c.nameEn,c.modelCode].some(v=>v.toLowerCase().includes(query.trim().toLowerCase())))&&(!category||c.category===category)),[catalogs,query,category]);
  const pages=Math.max(1,Math.ceil(filtered.length/12)),activePage=Math.min(page,pages),shown=filtered.slice((activePage-1)*12,activePage*12);
  return <section id="catalogs" className="mx-auto max-w-7xl px-5 py-12 md:px-8 md:py-16"><div className="mb-8 flex flex-wrap items-end justify-between gap-6"><div><p className="section-kicker">THE CATALOG LIBRARY</p><h2 className="mt-3 text-3xl font-medium md:text-4xl">{title??dict.sections.allCatalogs}</h2>{description&&<p className="mt-4 max-w-xl text-sm leading-7 text-(--color-bone)">{description}</p>}</div><span className="text-xs text-(--color-smoke)">{filtered.length} {ar?'مجموعة للعرض':'collections to explore'}</span></div>
    <div className="mb-8 rounded-2xl border border-(--color-line) bg-(--color-surface) p-4 sm:p-5"><div className="flex flex-wrap items-center gap-4"><label className="relative min-w-0 flex-1"><span className="sr-only">{dict.nav.search}</span><Search size={17} className="absolute start-4 top-1/2 -translate-y-1/2 text-(--color-smoke)"/><input id="site-search" value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}} placeholder={ar?'ابحث بالاسم أو كود المجموعة…':'Search by name or collection code…'} className="w-full rounded-lg border border-(--color-line) bg-(--color-ink) py-3 pe-4 ps-11 text-sm outline-none focus:border-(--color-gold)"/></label><span className="hidden items-center gap-2 text-xs text-(--color-smoke) sm:flex"><SlidersHorizontal size={15}/>{ar?'تصفح المجموعات':'Browse collections'}</span></div>
    {!hideCategories&&<div className="mt-4 flex flex-wrap gap-2">{[{slug:null,nameAr:dict.filters.all,nameEn:dict.filters.all},...categories].map(c=><button key={c.slug??'all'} aria-pressed={category===c.slug} onClick={()=>{setCategory(c.slug);setPage(1);}} className={`rounded-md border px-4 py-2 text-xs ${category===c.slug?'border-(--color-gold) bg-(--color-gold)/10 text-(--color-gold)':'border-transparent text-(--color-bone) hover:border-(--color-line)'}`}>{ar?c.nameAr:c.nameEn}</button>)}</div>}
    </div>
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{shown.map((c,i)=><CatalogCard key={c.id} catalog={c} locale={locale} dict={dict} priority={i<3}/>)}</div>
    {!shown.length&&<div className="rounded-xl border border-dashed border-(--color-line) py-14 text-center"><Search className="mx-auto text-(--color-smoke)"/><p className="mt-4 text-(--color-bone)">{ar?'لم نجد مجموعة بهذا البحث':'No matching collections'}</p><button className="mt-4 inline-flex items-center gap-2 text-sm text-(--color-gold)" onClick={()=>{setQuery('');setCategory(null);setPage(1);}}><X size={14}/>{ar?'مسح البحث':'Clear search'}</button></div>}
    {pages>1&&<nav aria-label={ar?'صفحات الكتالوجات':'Catalog pages'} className="mt-9 flex items-center justify-between border-t border-(--color-line) pt-6"><span className="text-xs text-(--color-smoke)">{ar?'الصفحة':'Page'} {activePage} / {pages}</span><div className="flex gap-2"><button disabled={activePage===1} onClick={()=>setPage(activePage-1)} aria-label={ar?'الصفحة السابقة':'Previous page'} className="rounded-lg border border-(--color-line) p-3 disabled:opacity-25"><ChevronRight size={16} className="ltr:rotate-180"/></button><button disabled={activePage===pages} onClick={()=>setPage(activePage+1)} aria-label={ar?'الصفحة التالية':'Next page'} className="rounded-lg border border-(--color-line) p-3 disabled:opacity-25"><ChevronLeft size={16} className="ltr:rotate-180"/></button></div></nav>}
  </section>;
}
