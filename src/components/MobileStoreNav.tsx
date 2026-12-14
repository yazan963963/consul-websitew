'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {Home,BookOpen,MapPin,UserRound} from 'lucide-react';
import type {Locale} from '@/i18n/config';
import CartLink from './CartLink';

export default function MobileStoreNav({locale}:{locale:Locale}){
  const path=usePathname(),ar=locale==='ar',base='/'+locale;
  const items=[{href:base,label:ar?'الرئيسية':'Home',icon:Home,active:path===base},{href:base+'/catalogs',label:ar?'الأقسام':'Collections',icon:BookOpen,active:path.startsWith(base+'/catalog')},{href:base+'/warehouses',label:ar?'المستودعات':'Locations',icon:MapPin,active:path.startsWith(base+'/warehouses')},{href:base+'/account',label:ar?'حسابي':'Account',icon:UserRound,active:path.startsWith(base+'/account')}];
  return <nav aria-label={ar?'التنقل السريع للجوال':'Mobile quick navigation'} className="store-bottom-nav fixed inset-x-0 bottom-0 z-[60] grid grid-cols-5 items-start border-t border-(--color-line) bg-(--color-ink) px-2 pt-2 lg:hidden">{items.slice(0,2).map(({href,label,icon:Icon,active})=><Link key={href} href={href} aria-current={active?'page':undefined} className={'flex min-w-0 flex-col items-center gap-1 rounded-xl px-1 py-2 text-[10px] '+(active?'bg-(--color-gold)/8 text-(--color-gold)':'text-(--color-smoke)')}><Icon size={19} strokeWidth={active?2:1.5}/><span>{label}</span></Link>)}<CartLink locale={locale} navigation active={path===base+'/cart'||path===base+'/checkout'}/>{items.slice(2).map(({href,label,icon:Icon,active})=><Link key={href} href={href} aria-current={active?'page':undefined} className={'flex min-w-0 flex-col items-center gap-1 rounded-xl px-1 py-2 text-[10px] '+(active?'bg-(--color-gold)/8 text-(--color-gold)':'text-(--color-smoke)')}><Icon size={19} strokeWidth={active?2:1.5}/><span>{label}</span></Link>)}</nav>;
}
