'use client';
import {useId,useState} from 'react';
import Link from 'next/link';
import {formatMoney} from '@/lib/money';
import {ShoppingBag,Check,Minus,Plus} from 'lucide-react';
import {readCart,writeCart,validQuantity,productSelection,mergeCartLines,type CartProduct,type CartLine} from '@/lib/cart';
import type {Locale} from '@/i18n/config';
import InventoryDisplay from './InventoryDisplay';
import type {PublicAvailability} from '@/lib/public-catalog';
import type {Warehouse} from '@/lib/types';

function swatch(name:string){
  const colors:Record<string,string>={'أسود':'#202020','اسود':'#202020','black':'#202020','أزرق ثلجي':'#92b8cd','كحلي':'#25334c','navy':'#25334c','navy blue':'#25334c','عنابي':'#8b3b48','burgundy':'#8b3b48','بيج ذهبي':'#c5b197','روز غولد':'#ca9a94','rose gold':'#ca9a94','أخضر داكن':'#3e5c4c','فضي أبيض':'#c4c9cd','فضي':'#c4c9cd','silver':'#c4c9cd','أبيض':'#f0f0ea','ابيض':'#f0f0ea','white':'#f0f0ea'};
  return colors[name.trim().toLowerCase()];
}
export default function ProductPurchase({product,locale,inventory,warehouses,previewOnly=false}:{product:CartProduct;locale:Locale;inventory:PublicAvailability[];warehouses:Warehouse[];previewOnly?:boolean}){
  const ar=locale==='ar',id=useId();
  const [quantities,setQuantities]=useState<Record<string,string>>({});
  const [message,setMessage]=useState(''),[failed,setFailed]=useState(false);
  let selection:CartLine[]=[];
  try{selection=productSelection(product,quantities);}catch{/* Invalid positive quantities are explained in the color card. */}
  const selected=Object.keys(quantities).length,valid=selection.length>0,total=selection.reduce((n,l)=>n+l.quantity,0);
  const units=ar?{piece:'حقيبة',set:'طقم',carton:'كرتون'}:{piece:'piece',set:'set',carton:'carton'};
  const unitLabel=previewOnly?(ar?'وحدات تجريبية':'demo units'):units[product.unit];
  const maximum=product.minimum+Math.floor((1000000-product.minimum)/product.step)*product.step;
  function change(color:string,value:string){
    setQuantities(previous=>{const next={...previous};if(value.trim()!==''&&Number(value)===0)delete next[color];else next[color]=value;return next;});
    setMessage('');setFailed(false);
  }
  function increase(color:string){
    const current=Number(quantities[color]??0);
    const next=!Number.isFinite(current)||current<product.minimum?product.minimum:product.minimum+(Math.floor((current-product.minimum)/product.step)+1)*product.step;
    if(next<=maximum)change(color,String(next));
  }
  function decrease(color:string){
    const current=Number(quantities[color]??0);
    const next=!Number.isFinite(current)||current<=product.minimum?0:Math.max(product.minimum,product.minimum+(Math.ceil((current-product.minimum)/product.step)-1)*product.step);
    change(color,String(next));
  }
  function add(){
    if(previewOnly)return;
    let chosen:CartLine[];try{chosen=productSelection(product,quantities);}catch{return;}
    try{writeCart(mergeCartLines(readCart(),chosen));setFailed(false);setMessage(ar?'تمت إضافة الألوان وكمياتها إلى السلة':'Colors and quantities added to your cart');}
    catch(error){setFailed(true);setMessage(error instanceof Error&&error.message==='capacity'?(ar?'السلة تتسع لـ100 صنف/لون. احذف بعض البنود أولاً.':'Your cart supports 100 product/color lines. Remove some items first.'):(ar?'تعذر حفظ السلة. تحقق من السماح بالتخزين في المتصفح.':'Unable to save your cart. Check browser storage permissions.'));}
  }
  return <section className="mt-4" aria-labelledby={id+'-title'}>
    {previewOnly?<p className="rounded-xl border border-(--color-gold)/30 bg-(--color-gold)/5 px-4 py-3 text-xs leading-6 text-(--color-gold)">{ar?'ألوان عشوائية للعرض فقط — لا تمثل ألوان المنتج أو مخزونه الفعلي. عدّادات الكمية لتوضيح الشكل، وليست طلباً.':'Random demo colors only — not actual product colors or stock. Quantity counters illustrate the layout, not an order.'}</p>:<p className="text-lg font-semibold text-(--color-gold)">{product.unitPriceMinor==null?(ar?'السعر بانتظار التسعير':'Price awaiting confirmation'):(ar?'سعر '+units[product.unit]+': ':'Price per '+units[product.unit]+': ')+formatMoney(product.unitPriceMinor,locale)}</p>}
    <div className="mb-3 mt-5 flex items-center justify-between gap-3"><h4 id={id+'-title'} className="text-sm font-medium">{ar?'كمية الطلب لكل لون':'Order quantity per color'}</h4>{selected>0&&<button type="button" onClick={()=>{setQuantities({});setMessage('');setFailed(false);}} className="text-xs text-(--color-bone) underline underline-offset-4">{ar?'تصفير الاختيارات':'Reset selection'}</button>}</div>
    <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:grid-cols-3">{product.colors.map((color,index)=>{
      const value=quantities[color.name]??'0',quantity=value.trim()===''?NaN:Number(value),active=Number.isFinite(quantity)&&quantity>0;
      const invalid=Object.hasOwn(quantities,color.name)&&!validQuantity(quantity,product.minimum,product.step),fieldId=id+'-'+index,hex=swatch(color.name);
      return <div key={color.name} className={'flex min-w-0 flex-col items-center rounded-xl border p-3 text-center transition-colors '+(active?'border-(--color-gold)/70 bg-(--color-gold)/5':'border-(--color-line) bg-(--color-ink)/20')}>
        <label htmlFor={fieldId} className="mb-3 flex min-h-7 max-w-full flex-wrap items-center justify-center gap-2 text-sm"><span aria-hidden="true" className="size-3 shrink-0 rounded-full border border-(--color-bone)/50" style={{backgroundColor:hex??'transparent'}}/><span>{color.name}</span></label>
        {color.available?<div dir="ltr" className="flex max-w-full items-center overflow-hidden rounded-lg border border-(--color-line) bg-(--color-ink)"><button type="button" aria-label={(ar?'تقليل كمية ':'Decrease quantity: ')+color.name} disabled={quantity===0} onClick={()=>decrease(color.name)} className="grid size-10 shrink-0 place-items-center text-(--color-bone) transition hover:text-(--color-gold) disabled:opacity-25"><Minus size={15}/></button><input id={fieldId} type="number" inputMode="numeric" min={0} max={maximum} step={1} value={value} aria-label={(ar?'كمية ':'Quantity: ')+color.name} aria-invalid={invalid} aria-describedby={invalid?fieldId+'-error':undefined} onChange={e=>change(color.name,e.target.value)} onBlur={()=>{if(value.trim()==='')change(color.name,'0');}} className="h-10 w-12 min-w-0 appearance-none bg-transparent text-center text-base font-semibold outline-none focus:ring-2 focus:ring-inset focus:ring-(--color-gold)"/><button type="button" aria-label={(ar?'زيادة كمية ':'Increase quantity: ')+color.name} disabled={Number.isFinite(quantity)&&quantity>=maximum} onClick={()=>increase(color.name)} className="grid size-10 shrink-0 place-items-center text-(--color-gold) disabled:opacity-25"><Plus size={15}/></button></div>:<p className="flex min-h-10 items-center text-xs font-medium text-red-400">{ar?'نفدت الكمية':'Out of stock'}</p>}
        {invalid&&<p id={fieldId+'-error'} role="alert" className="mt-2 text-xs leading-5 text-red-400">{ar?'الحد الأدنى '+product.minimum+' والزيادة '+product.step:'Minimum '+product.minimum+', increment '+product.step}</p>}
      </div>;
    })}</div>
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-(--color-line) px-4 py-3"><p className="text-sm text-(--color-bone)">{valid?(ar?'الإجمالي: '+total+' '+unitLabel:'Total: '+total+' '+unitLabel):selected?(ar?'راجع الكميات المدخلة':'Review entered quantities'):(ar?'الإجمالي: 0 '+unitLabel:'Total: 0 '+unitLabel)}</p>{valid&&product.unitPriceMinor!=null&&<p className="font-semibold text-(--color-gold)">{formatMoney(total*product.unitPriceMinor,locale)}</p>}</div>
    <div className="mt-4 flex flex-wrap items-center gap-4"><button type="button" onClick={add} disabled={!valid||previewOnly} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-(--color-gold) px-5 py-3 text-sm font-semibold text-(--color-ink) disabled:cursor-not-allowed disabled:opacity-40"><ShoppingBag size={17}/>{previewOnly?(ar?'معاينة فقط — غير قابل للطلب':'Preview only — not orderable'):(ar?'إضافة الألوان المختارة للسلة':'Add selected colors to cart')}</button>{!previewOnly&&<Link href={'/'+locale+'/cart'} className="text-sm text-(--color-bone) underline underline-offset-4">{ar?'عرض السلة':'View cart'}</Link>}</div>
    {message&&<p role={failed?'alert':'status'} className={'mt-3 text-sm '+(failed?'text-red-400':'text-(--color-bone)')}>{!failed&&<Check size={14} className="me-1 inline"/>}{message}</p>}
    {!previewOnly&&<><p className="mt-3 text-[11px] leading-6 text-(--color-smoke)">{ar?'اترك اللون على صفر إذا ما بدك تطلبه. الحد الأدنى لكل لون '+product.minimum+'، والزيادة '+product.step+'. الضريبة والشحن بتأكيد المبيعات.':'Leave a color at zero to skip it. Minimum per color '+product.minimum+', increment '+product.step+'. Tax and shipping require sales confirmation.'}</p>
    <details className="mt-4 rounded-xl border border-(--color-line) px-4 py-3"><summary className="cursor-pointer text-xs text-(--color-bone)">{ar?'التوفر حسب المستودع ومعلومات الطلب':'Warehouse availability & ordering information'}</summary><div className="mt-4"><InventoryDisplay inventory={inventory} warehouses={warehouses} locale={locale}/><p className="text-xs leading-6 text-(--color-bone)">{ar?'إعادة إضافة نفس اللون تستبدل كميته فقط. الصفر هنا لا يحذف لوناً أُضيف سابقاً؛ تقدر تحذفه من السلة. الطلب يحتاج حساب عميل معتمد، والدفع الإلكتروني غير مفعّل.':'Re-adding a color replaces its quantity only. Zero here does not remove previously added cart lines; remove them in the cart. An approved account is required to submit requests. Online payment is disabled.'}</p></div></details></>}
  </section>;
}
