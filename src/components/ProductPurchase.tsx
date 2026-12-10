'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShoppingBag,Check } from 'lucide-react';
import {readCart,writeCart,validQuantity,type CartProduct} from '@/lib/cart';
import type { Locale } from '@/i18n/config';
import InventoryDisplay from './InventoryDisplay';
import type { PublicAvailability } from '@/lib/public-catalog';
import type { Warehouse } from '@/lib/types';

export default function ProductPurchase({product,locale,inventory,warehouses}:{product:CartProduct;locale:Locale;inventory:PublicAvailability[];warehouses:Warehouse[]}){
  const ar=locale==='ar',router=useRouter();
  const [color,setColor]=useState(product.colors.find(c=>c.available)?.name??product.colors[0]?.name??'');
  const [quantity,setQuantity]=useState(product.minimum),[message,setMessage]=useState('');
  const available=product.colors.find(c=>c.name===color)?.available;
  const valid=validQuantity(quantity,product.minimum,product.step);
  function add(checkout=false){
    if(!available||!valid)return;
    try{
      const lines=readCart().filter(l=>l.productId!==product.id||l.color!==color);
      if(lines.length>=100)throw new Error();
      writeCart([...lines,{productId:product.id,color,quantity}]);
      setMessage(ar?'تم حفظ اللون والكمية في السلة':'Color and quantity saved to cart');
      if(checkout)router.push(`/${locale}/checkout`);
    }catch{setMessage(ar?'تعذر حفظ السلة. تحقق من السماح بالتخزين في المتصفح.':'Unable to save your cart. Check browser storage permissions.');}
  }
  return <><InventoryDisplay inventory={inventory} warehouses={warehouses} locale={locale} selectedColor={color} onSelectColor={value=>{setColor(value);setMessage('');}}/><section className="mt-5 rounded-2xl border border-(--color-gold)/25 bg-(--color-gold)/5 p-5">
    <h4 className="mb-4 flex items-center gap-2 font-medium"><ShoppingBag size={18} className="text-(--color-gold)"/>{ar?'تجهيز طلب الجملة':'Prepare wholesale order'}</h4>
    <div className="grid gap-4 sm:grid-cols-[1fr_160px]"><label className="text-sm">{ar?'اختر اللون':'Choose color'}<select value={color} onChange={e=>{setColor(e.target.value);setMessage('');}} className="mt-2 w-full rounded-xl border border-(--color-line) bg-(--color-ink) p-3">{product.colors.map(c=><option key={c.name} value={c.name}>{c.name}{!c.available?(ar?' — نفدت الكمية':' — Out of stock'):''}</option>)}</select></label><label className="text-sm">{ar?'عدد وحدات البيع':'Selling units'}<input type="number" min={product.minimum} max={1000000} step={product.step} value={Number.isNaN(quantity)?'':quantity} onChange={e=>{setQuantity(e.target.valueAsNumber);setMessage('');}} className="mt-2 w-full rounded-xl border border-(--color-line) bg-(--color-ink) p-3"/></label></div>
    <p className="mt-3 text-xs text-(--color-smoke)">{ar?`الحد الأدنى ${product.minimum}، والزيادة كل ${product.step} وحدة بيع. السعر يُحدد لاحقاً.`:`Minimum ${product.minimum}; increments of ${product.step} selling units. Price to be confirmed.`}</p>
    {!valid&&<p role="alert" className="mt-2 text-sm text-amber-400">{ar?'اختر كمية توافق الحد الأدنى ومضاعفات الطلب.':'Choose a quantity matching the minimum and order increment.'}</p>}
    {!available&&<p className="mt-2 text-sm text-red-400">{ar?'هذا اللون نفدت كميته':'This color is out of stock'}</p>}
    <div className="mt-5 flex flex-wrap gap-3"><button onClick={()=>add()} disabled={!available||!valid} className="flex items-center gap-2 rounded-xl bg-(--color-gold) px-5 py-3 text-sm font-medium text-(--color-ink) disabled:cursor-not-allowed disabled:opacity-40"><ShoppingBag size={16}/>{ar?'إضافة إلى السلة':'Add to cart'}</button><button onClick={()=>add(true)} disabled={!available||!valid} className="rounded-xl border border-(--color-gold)/50 px-5 py-3 text-sm text-(--color-gold) disabled:opacity-40">{ar?'متابعة لإتمام الطلب':'Continue to checkout'}</button><Link href={`/${locale}/cart`} className="self-center text-sm underline underline-offset-4">{ar?'عرض السلة':'View cart'}</Link></div>
    <p role="status" className="mt-3 text-sm text-(--color-bone)">{message&&<><Check size={14} className="me-1 inline"/>{message}</>}</p>
    <p className="mt-2 text-xs text-(--color-smoke)">{ar?'وضع معاينة: الدفع وإرسال الطلبات غير مفعّلين. إضافة اللون نفسه مرة أخرى تستبدل كميته المختارة.':'Preview mode: payments and order submission are disabled. Adding the same color again replaces its selected quantity.'}</p>
  </section></>;
}
