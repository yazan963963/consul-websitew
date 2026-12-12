'use client';
import Image from 'next/image';
import Link from 'next/link';
import {usePathname,useRouter} from 'next/navigation';
import {useState} from 'react';
import {Search,Menu,X,ArrowUpLeft,ArrowUpRight} from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import CartLink from './CartLink';
import type {Locale} from '@/i18n/config';
import type {Dictionary} from '@/i18n/getDictionary';

export default function Navbar({locale,dict}:{locale:Locale;dict:Dictionary;whatsapp?:string}){
  const [open,setOpen]=useState(false),path=usePathname(),router=useRouter(),ar=locale==='ar';
  const other=ar?'en':'ar',Arrow=ar?ArrowUpLeft:ArrowUpRight;
  const links=[{href:`/${locale}`,label:ar?'الرئيسية':'Home'},{href:`/${locale}/warehouses`,label:ar?'المستودعات':'Warehouses'},{href:`/${locale}/catalogs`,label:dict.nav.catalogs},{href:`/${locale}/account`,label:ar?'حساب الجملة':'My account'}];
  return <header className="store-header"><div className="border-b border-(--color-line)"><div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-2 text-[10px] text-(--color-bone) md:px-8"><span className="uppercase tracking-[.2em]">CONSUL <span className="mx-2 text-(--color-gold)">/</span> {ar?'منصة الجملة':'WHOLESALE'}</span><span>{ar?'مكتبة الشركة':'THE CONSUL LIBRARY'}</span></div></div><div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-5 px-5 md:px-8"><Link href={`/${locale}`} aria-label="CONSUL" onClick={()=>setOpen(false)} className="relative h-14 w-28 shrink-0"><Image src="/brand/consul-logo-transparent.png" alt="CONSUL" fill priority sizes="112px" className="object-contain"/></Link><nav aria-label={ar?'التنقل الرئيسي':'Main navigation'} className="hidden items-center gap-9 md:flex">{links.map(l=><Link key={l.href} href={l.href} aria-current={path===l.href?'page':undefined} className={`border-b py-2 text-sm transition ${path===l.href?'border-(--color-gold) text-(--color-ivory)':'border-transparent text-(--color-bone) hover:text-(--color-gold)'}`}>{l.label}</Link>)}</nav><div className="flex items-center gap-2 sm:gap-3"><button aria-label={dict.nav.search} className="hidden rounded-full border border-(--color-line) p-2 text-(--color-bone) sm:block" onClick={()=>{const input=document.getElementById('site-search');if(input)input.focus();else router.push(`/${locale}/catalogs`);}}><Search size={17}/></button><CartLink locale={locale}/><ThemeToggle/><button onClick={()=>router.push(path.replace(`/${locale}`,`/${other}`))} className="px-1 text-xs text-(--color-bone)" aria-label={ar?'English':'العربية'}>{other.toUpperCase()}</button><button aria-expanded={open} aria-label={ar?'القائمة':'Menu'} onClick={()=>setOpen(!open)} className="p-1 md:hidden">{open?<X size={21}/>:<Menu size={21}/>}</button></div></div>
    {open&&<nav className="border-t border-(--color-line) bg-(--color-ink) px-5 pb-6 md:hidden">{links.map(l=><Link key={l.href} href={l.href} onClick={()=>setOpen(false)} className="flex items-center justify-between border-b border-(--color-line) py-4 text-sm">{l.label}<Arrow size={16} className="text-(--color-gold)"/></Link>)}</nav>}
  </header>;
}
