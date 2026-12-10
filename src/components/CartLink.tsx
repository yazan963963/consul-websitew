'use client';
import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { useEffect,useState } from 'react';
import { readCart } from '@/lib/cart';
import type { Locale } from '@/i18n/config';

export default function CartLink({locale}:{locale:Locale}){
  const [count,setCount]=useState(0);
  useEffect(()=>{const update=()=>{try{setCount(readCart().reduce((sum,l)=>sum+l.quantity,0));}catch{setCount(0);}};update();window.addEventListener('storage',update);window.addEventListener('consul-cart-updated',update);return()=>{window.removeEventListener('storage',update);window.removeEventListener('consul-cart-updated',update);};},[]);
  return <Link href={`/${locale}/cart`} aria-label={locale==='ar'?`السلة، ${count} وحدة بيع`:`Cart, ${count} units`} className="relative rounded-full border border-(--color-line) p-2 text-(--color-gold)"><ShoppingBag size={18}/>{count>0&&<span className="absolute -end-2 -top-2 min-w-4 rounded-full bg-(--color-gold) px-1 text-center text-[10px] text-(--color-ink)">{count}</span>}</Link>;
}
