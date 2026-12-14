'use client';
import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { useEffect,useState } from 'react';
import { readCart } from '@/lib/cart';
import type { Locale } from '@/i18n/config';

export default function CartLink({locale,navigation=false,active=false}:{locale:Locale;navigation?:boolean;active?:boolean}){
  const [count,setCount]=useState(0);
  useEffect(()=>{const update=()=>{try{setCount(readCart().reduce((sum,l)=>sum+l.quantity,0));}catch{setCount(0);}};update();window.addEventListener('storage',update);window.addEventListener('consul-cart-updated',update);return()=>{window.removeEventListener('storage',update);window.removeEventListener('consul-cart-updated',update);};},[]);
  if(navigation)return <Link href={`/${locale}/cart`} aria-current={active?'page':undefined} aria-label={locale==='ar'?`السلة، ${count} وحدة بيع`:`Cart, ${count} units`} className={'relative flex min-w-0 flex-col items-center gap-1 rounded-xl px-1 py-2 text-[10px] '+(active?'bg-(--color-gold)/8 text-(--color-gold)':'text-(--color-smoke)')}><span className="relative"><ShoppingBag size={19} strokeWidth={active?2:1.5}/>{count>0&&<span className="absolute -end-3 -top-2 min-w-4 rounded-full bg-(--color-gold) px-1 text-center text-[9px] text-(--color-ink)">{count>99?'99+':count}</span>}</span><span>{locale==='ar'?'السلة':'Cart'}</span></Link>;
  return <Link href={`/${locale}/cart`} aria-label={locale==='ar'?`السلة، ${count} وحدة بيع`:`Cart, ${count} units`} className="relative rounded-full border border-(--color-line) p-2 text-(--color-gold)"><ShoppingBag size={18}/>{count>0&&<span className="absolute -end-2 -top-2 min-w-4 rounded-full bg-(--color-gold) px-1 text-center text-[10px] text-(--color-ink)">{count>99?'99+':count}</span>}</Link>;
}
