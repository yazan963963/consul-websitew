import type {CartLine,CartProduct} from '@/lib/cart';
import {formatMoney} from '@/lib/money';
export function LinePricing({product,quantity,locale}:{product:CartProduct;quantity:number;locale:string}){
  const ar=locale==='ar';
  if(product.unitPriceMinor==null)return <p className="mt-3 text-sm text-(--color-gold)">{ar?'السعر بانتظار التسعير؛ ليس مجانياً':'Awaiting pricing; not free'}</p>;
  const total=product.unitPriceMinor*quantity;
  return <div className="mt-3 flex flex-wrap justify-between gap-3 text-sm"><span className="text-(--color-bone)">{ar?'سعر وحدة البيع: ':'Unit price: '}{formatMoney(product.unitPriceMinor,locale)}</span><span className="font-medium text-(--color-gold)">{ar?'إجمالي البند: ':'Line total: '}{Number.isSafeInteger(total)?formatMoney(total,locale):'—'}</span></div>;
}
export default function CartPricing({products,lines,locale}:{products:CartProduct[];lines:CartLine[];locale:string}){
  const ar=locale==='ar';let subtotal=0,missing=0;
  for(const line of lines){const product=products.find(p=>p.id===line.productId);if(product?.unitPriceMinor==null){missing++;continue;}subtotal+=product.unitPriceMinor*line.quantity;}
  const safe=Number.isSafeInteger(subtotal);
  return <div className="space-y-3 border-y border-(--color-line) py-5 text-sm"><div className="flex flex-wrap justify-between gap-3"><span>{missing?(ar?'مجموع البنود المسعّرة':'Priced items subtotal'):(ar?'إجمالي المنتجات':'Products subtotal')}</span><span className="font-bold text-(--color-gold)">{safe&&missing<lines.length?formatMoney(subtotal,locale):(ar?'بانتظار التسعير':'Awaiting pricing')}</span></div>{missing>0&&<p className="text-xs leading-6 text-(--color-bone)">{ar?`${missing} بند بانتظار التسعير؛ المجموع أعلاه جزئي ولا يشمل البنود غير المسعّرة.`:`${missing} line(s) await pricing. The subtotal above is partial and excludes unpriced lines.`}</p>}{(ar?['الضريبة','الشحن']:['Tax','Shipping']).map(label=><div key={label} className="flex justify-between gap-3"><span>{label}</span><span className="text-(--color-bone)">{ar?'بتأكيد المبيعات':'Sales confirmation required'}</span></div>)}<p className="text-xs leading-6 text-(--color-bone)">{ar?'الإجمالي النهائي بعد تأكيد الضريبة والشحن. يُعتمد سعر قاعدة البيانات عند إرسال الطلب، ولا تُعد هذه الصفحة فاتورة ضريبية.':'The final total requires tax and shipping confirmation. Prices are taken from the database at submission. This page is not a tax invoice.'}</p></div>;
}
