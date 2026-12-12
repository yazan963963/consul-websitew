'use client';
import {useId,useState} from 'react';
import Link from 'next/link';
import {formatMoney} from '@/lib/money';
import {useRouter} from 'next/navigation';
import {ShoppingBag,Check,Minus,Plus} from 'lucide-react';
import {readCart,writeCart,validQuantity,productSelection,mergeCartLines,type CartProduct,type CartLine} from '@/lib/cart';
import type {Locale} from '@/i18n/config';
import InventoryDisplay from './InventoryDisplay';
import type {PublicAvailability} from '@/lib/public-catalog';
import type {Warehouse} from '@/lib/types';

export default function ProductPurchase({product,locale,inventory,warehouses}:{product:CartProduct;locale:Locale;inventory:PublicAvailability[];warehouses:Warehouse[]}){
  const ar=locale==='ar',router=useRouter(),id=useId();
  const [quantities,setQuantities]=useState<Record<string,string>>({});
  const [message,setMessage]=useState(''),[failed,setFailed]=useState(false);
  const selected=Object.keys(quantities).length;
  let selection:CartLine[]=[];
  try{selection=productSelection(product,quantities);}catch{/* Fields explain invalid quantities. */}
  const valid=selection.length>0,total=selection.reduce((n,l)=>n+l.quantity,0);
  function change(color:string,value:string|undefined){
    setQuantities(previous=>{const next={...previous};if(value===undefined)delete next[color];else next[color]=value;return next;});
    setMessage('');setFailed(false);
  }
  function add(checkout=false){
    let chosen:CartLine[];
    try{chosen=productSelection(product,quantities);}catch{return;}
    try{
      writeCart(mergeCartLines(readCart(),chosen));setFailed(false);
      setMessage(ar?'تم حفظ الألوان وكمياتها في السلة':'Selected colors and quantities saved to cart');
      if(checkout)router.push('/'+locale+'/checkout');
    }catch(error){
      setFailed(true);
      setMessage(error instanceof Error&&error.message==='capacity'?(ar?'السلة تتسع لـ100 صنف/لون. احذف بعض البنود أولاً.':'Your cart supports 100 product/color lines. Remove some items first.'):(ar?'تعذر حفظ السلة. تحقق من السماح بالتخزين في المتصفح.':'Unable to save your cart. Check browser storage permissions.'));
    }
  }
  return <><InventoryDisplay inventory={inventory} warehouses={warehouses} locale={locale}/><section className="mt-5 border-t border-(--color-line) pt-6" aria-labelledby={id+'-title'}>
    <h4 id={id+'-title'} className="flex items-center gap-2 font-medium"><ShoppingBag size={18} className="text-(--color-gold)"/>{ar?'اختر ألوان طلبك وكمياتها':'Choose order colors and quantities'}</h4>
    <p className="mb-4 mt-2 text-sm leading-6 text-(--color-bone)">{ar?'حدّد أكثر من لون، ثم أدخل كمية مستقلة لكل لون.':'Select multiple colors and enter a separate quantity for each.'}</p>
    <div className="space-y-2">{product.colors.map((color,index)=>{
      const checked=Object.hasOwn(quantities,color.name),value=quantities[color.name]??String(product.minimum),quantity=value.trim()===''?NaN:Number(value);
      const invalid=checked&&!validQuantity(quantity,product.minimum,product.step),fieldId=id+'-'+index;
      return <div key={color.name} className={'rounded-xl border p-3 transition-colors '+(checked?'border-(--color-gold)/60 bg-(--color-gold)/5':'border-(--color-line) bg-(--color-ink)/30')+(!color.available?' opacity-60':'')}>
        <div className="flex flex-wrap items-center justify-between gap-3"><label htmlFor={fieldId+'-select'} className="flex min-w-0 cursor-pointer items-center gap-3"><input id={fieldId+'-select'} type="checkbox" checked={checked} disabled={!color.available} onChange={e=>change(color.name,e.target.checked?String(product.minimum):undefined)} className="size-4 accent-(--color-gold)"/><span><span className="block text-sm font-medium">{color.name}</span><span className={'mt-1 block text-[11px] '+(color.available?'text-(--color-bone)':'text-red-400')}>{color.available?(ar?'متاح للطلب':'Available to order'):(ar?'نفدت الكمية':'Out of stock')}</span></span></label>
          <div className="flex shrink-0 items-center gap-1 rounded-lg border border-(--color-line) bg-(--color-ink)"><button type="button" aria-label={(ar?'تقليل كمية ':'Decrease quantity: ')+color.name} disabled={!checked||!color.available||!Number.isFinite(quantity)||quantity-product.step<product.minimum} onClick={()=>change(color.name,String(quantity-product.step))} className="grid size-9 place-items-center disabled:opacity-25"><Minus size={14}/></button><input id={fieldId+'-quantity'} type="number" inputMode="numeric" min={product.minimum} max={1000000} step={product.step} disabled={!checked||!color.available} value={checked?value:''} placeholder="—" aria-label={(ar?'كمية ':'Quantity: ')+color.name} aria-invalid={invalid} aria-describedby={invalid?fieldId+'-error':undefined} onChange={e=>change(color.name,e.target.value)} className="h-10 w-20 min-w-0 bg-transparent text-center text-sm outline-none focus:ring-2 focus:ring-(--color-gold) disabled:opacity-40"/><button type="button" aria-label={(ar?'زيادة كمية ':'Increase quantity: ')+color.name} disabled={!checked||!color.available||!Number.isFinite(quantity)||quantity+product.step>1000000} onClick={()=>change(color.name,String(quantity+product.step))} className="grid size-9 place-items-center disabled:opacity-25"><Plus size={14}/></button></div>
        </div>{invalid&&<p id={fieldId+'-error'} role="alert" className="mt-2 text-xs text-red-400">{ar?'أدخل كمية صحيحة توافق الحد الأدنى والزيادة المحددة.':'Enter a valid quantity matching the minimum and increment.'}</p>}
      </div>;
    })}</div>
    <p className="mt-4 text-sm font-medium text-(--color-gold)">{product.unitPriceMinor==null?(ar?'بانتظار تسعير الموديل':'Model price pending'):(ar?'سعر وحدة البيع: ':'Price per selling unit: ')+formatMoney(product.unitPriceMinor,locale)}</p>
    <p className="mt-3 text-xs leading-6 text-(--color-bone)">{ar?'الحد الأدنى لكل لون '+product.minimum+'، والزيادة كل '+product.step+' وحدة بيع. الضريبة والشحن بتأكيد المبيعات.':'Minimum per color '+product.minimum+'; increments of '+product.step+' selling units. Tax and shipping require sales confirmation.'}</p>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-(--color-line) px-4 py-3 text-sm"><span>{selected} {ar?'ألوان محددة':'colors selected'}</span><span className="font-medium text-(--color-gold)">{valid?(ar?'الإجمالي: '+total+' وحدة بيع':'Total: '+total+' selling units'):selected?(ar?'راجع كميات الألوان المحددة':'Check selected quantities'):(ar?'اختر الألوان المطلوبة':'Select your colors')}</span></div>
    <div className="mt-5 flex flex-wrap gap-3"><button type="button" onClick={()=>add()} disabled={!valid} className="flex items-center gap-2 rounded-lg bg-(--color-gold) px-5 py-3 text-sm font-medium text-(--color-ink) disabled:cursor-not-allowed disabled:opacity-40"><ShoppingBag size={16}/>{ar?'إضافة الألوان إلى السلة':'Add selected colors to cart'}</button><button type="button" onClick={()=>add(true)} disabled={!valid} className="rounded-lg border border-(--color-line) px-5 py-3 text-sm text-(--color-gold) disabled:opacity-40">{ar?'متابعة لإتمام الطلب':'Continue to checkout'}</button><Link href={'/'+locale+'/cart'} className="self-center text-sm underline underline-offset-4">{ar?'عرض السلة':'View cart'}</Link></div>
    <p role={failed?'alert':'status'} className={'mt-3 text-sm '+(failed?'text-red-400':'text-(--color-bone)')}>{message&&<>{!failed&&<Check size={14} className="me-1 inline"/>}{message}</>}</p>
    <p className="mt-2 text-xs leading-6 text-(--color-bone)">{ar?'كل لون يُحفظ كبند مستقل. إعادة إضافة اللون نفسه تستبدل كميته فقط. إرسال الطلب متاح لحسابات الجملة المعتمدة؛ الأسعار والتوفر تحتاج تأكيد المبيعات، والدفع الإلكتروني غير مفعّل.':'Each color is a separate cart line. Re-adding it replaces its quantity only. Approved wholesale accounts may submit requests; sales must confirm pricing and availability. Online payment is disabled.'}</p>
  </section></>;
}
