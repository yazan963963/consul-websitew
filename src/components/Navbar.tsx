'use client';
import Image from 'next/image';
import Link from 'next/link';
import {usePathname,useRouter} from 'next/navigation';
import {useEffect,useId,useState} from 'react';
import {Search,Menu,X,ArrowUpLeft,ArrowUpRight} from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import CartLink from './CartLink';
import type {Locale} from '@/i18n/config';
import type {Dictionary} from '@/i18n/getDictionary';

export default function Navbar({locale,dict}:{locale:Locale;dict:Dictionary;whatsapp?:string}){
  const [open,setOpen]=useState(false),path=usePathname(),router=useRouter(),ar=locale==='ar',menuId=useId();
  const other=ar?'en':'ar',base='/'+locale,Arrow=ar?ArrowUpLeft:ArrowUpRight;
  const links=[{href:base,label:ar?'الرئيسية':'Home'},{href:base+'/warehouses',label:ar?'المستودعات':'Locations'},{href:base+'/catalogs',label:ar?'أقسام الحقائب':'Collections'},{href:base+'/account',label:ar?'حساب الجملة':'My account'}];
  function active(href:string){return href===base?path===base:path===href||path.startsWith(href+'/')||(href===base+'/catalogs'&&path.startsWith(base+'/catalog/'));}
  useEffect(()=>{setOpen(false);},[path]);
  useEffect(()=>{if(!open)return;const close=(event:KeyboardEvent)=>{if(event.key==='Escape')setOpen(false);};document.addEventListener('keydown',close);return()=>document.removeEventListener('keydown',close);},[open]);
  function search(){setOpen(false);const input=document.getElementById('site-search');if(input){input.scrollIntoView({block:'center',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});input.focus({preventScroll:true});}else router.push(base+'/catalogs#catalogs');}
  return <header className="store-header"><div className="border-b border-(--color-line)"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-2 text-[9px] text-(--color-smoke) md:px-8"><span className="uppercase tracking-[.23em]">CONSUL <span className="mx-2 text-(--color-gold)">/</span> WHOLESALE</span><span>{ar?'مكتبة الحقائب':'THE LUGGAGE LIBRARY'}</span></div></div>
    <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-5 md:px-8"><Link href={base} aria-label="CONSUL" onClick={()=>setOpen(false)} className="relative h-14 w-24 shrink-0 sm:w-28"><Image src="/brand/consul-logo-transparent.png" alt="CONSUL" fill priority sizes="112px" className="object-contain"/></Link><nav aria-label={ar?'التنقل الرئيسي':'Main navigation'} className="hidden items-center gap-7 lg:flex">{links.map(link=><Link key={link.href} href={link.href} aria-current={active(link.href)?'page':undefined} className={'relative py-3 text-sm transition '+(active(link.href)?'text-(--color-ivory) after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-(--color-gold)':'text-(--color-bone) hover:text-(--color-gold)')}>{link.label}</Link>)}</nav>
      <div className="flex items-center gap-2 sm:gap-3"><button type="button" aria-label={dict.nav.search} className="grid size-9 place-items-center rounded-full border border-(--color-line) text-(--color-bone) transition hover:border-(--color-gold)/40" onClick={search}><Search size={16}/></button><div className="hidden lg:block"><CartLink locale={locale}/></div><ThemeToggle/><button type="button" onClick={()=>router.push(path.replace(base,'/'+other))} className="px-1 text-[11px] text-(--color-bone)" aria-label={ar?'English':'العربية'}>{other.toUpperCase()}</button><button type="button" aria-expanded={open} aria-controls={menuId} aria-label={ar?'القائمة':'Menu'} onClick={()=>setOpen(!open)} className="grid size-8 place-items-center text-(--color-ivory) lg:hidden">{open?<X size={20}/>:<Menu size={20}/>}</button></div>
    </div>
    {open&&<nav id={menuId} aria-label={ar?'قائمة الجوال':'Mobile menu'} className="max-h-[calc(100svh-190px)] overflow-y-auto border-t border-(--color-line) bg-(--color-ink) px-5 pb-5 lg:hidden">{links.map(link=><Link key={link.href} href={link.href} onClick={()=>setOpen(false)} aria-current={active(link.href)?'page':undefined} className={'flex items-center justify-between border-b border-(--color-line) py-4 text-sm '+(active(link.href)?'text-(--color-gold)':'text-(--color-bone)')}>{link.label}<Arrow size={15} className="text-(--color-gold)"/></Link>)}<Link href={base+'/account/orders'} onClick={()=>setOpen(false)} className="mt-4 inline-flex text-xs text-(--color-smoke)">{ar?'متابعة طلباتي':'Track my requests'}</Link></nav>}
  </header>;
}
