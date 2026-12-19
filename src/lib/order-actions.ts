'use server';
import {revalidatePath} from 'next/cache';
import {redirect} from 'next/navigation';
import {getCustomer} from './customers';
import {requirePermission} from './auth';
import {getSupabaseClient} from './supabase/client';
import {ORDER_STATUSES,type OrderStatus} from './orders';
import {recordActivity} from './activity';
import type {CartLine} from './cart';
import {getProduct} from './products';
import {isStorefrontProduct,verifiedInventory} from './storefront-products';
import {daftraVariantIdentities} from './model-families';
export interface SubmitOrderState {error?:string;orderId?:string;placed?:CartLine[]}
export async function submitOrder(locale:string,_previous:SubmitOrderState,form:FormData):Promise<SubmitOrderState>{
  const ar=locale==='ar';if(!['ar','en'].includes(locale))return {error:'Invalid locale'};
  const customer=await getCustomer();
  if(!customer)return {error:ar?'سجّل دخول حساب العميل أولاً.':'Sign in to your customer account first.'};
  if(customer.status!=='approved')return {error:ar?'حسابك يحتاج اعتماد الإدارة قبل إرسال الطلبات.':'Your account must be approved before submitting requests.'};
  const delivery=Object.fromEntries(['business','contact','phone','city','address','delivery','notes'].map(k=>[k,String(form.get(k)??'').trim()]));
  if(delivery.business.length<2||delivery.business.length>160||delivery.contact.length<2||delivery.contact.length>160||!/^\+?[0-9 ()-]{7,25}$/.test(delivery.phone)||delivery.city.length<2||delivery.city.length>120||delivery.address.length<3||delivery.address.length>1000||delivery.notes.length>1000||!['delivery','pickup'].includes(delivery.delivery)||form.get('consent')!=='on')return {error:ar?'راجع بيانات المنشأة والاستلام والموافقة على إرسال الطلب.':'Check business/delivery details and consent.'};
  let lines:(CartLine&{expectedUnitPriceMinor:number|null})[];
  try{
    const raw=String(form.get('lines')??'');if(raw.length>50000)throw Error();
    const parsed=JSON.parse(raw);if(!Array.isArray(parsed)||!parsed.length||parsed.length>100)throw Error();
    lines=parsed.map((value:unknown)=>{if(!value||typeof value!=='object')throw Error();const l=value as Record<string,unknown>;if(typeof l.productId!=='string'||!/^[0-9a-f-]{36}$/i.test(l.productId)||typeof l.color!=='string'||!l.color||l.color.length>160||typeof l.quantity!=='number'||!Number.isSafeInteger(l.quantity)||l.quantity<1||l.quantity>1000000)throw Error();const price=l.expectedUnitPriceMinor;if(price!==null&&(typeof price!=='number'||!Number.isSafeInteger(price)||price<1||price>10000000))throw Error();return {productId:l.productId,color:l.color,quantity:l.quantity,expectedUnitPriceMinor:price as number|null};});
  }catch{return {error:ar?'السلة غير صالحة. راجع الألوان والكميات.':'Invalid cart. Review colors and quantities.'};}
  const key=String(form.get('requestKey')??'');if(!/^[0-9a-f-]{36}$/i.test(key))return {error:ar?'أعد فتح صفحة إتمام الطلب.':'Reopen checkout and retry.'};
  const db=getSupabaseClient();if(!db)return {error:ar?'خدمة الطلبات غير متاحة حالياً.':'Order service is unavailable.'};
  try {
    const ids=[...new Set(lines.map(line=>line.productId))];
    const products=new Map<string,Awaited<ReturnType<typeof getProduct>>>();
    for(let i=0;i<ids.length;i+=10) await Promise.all(ids.slice(i,i+10).map(async id=>products.set(id,await getProduct(id))));
    const usedStock = new Set<string>();
    for(const line of lines){
      const product=products.get(line.productId);
      const variant = product && verifiedInventory(product).find(v=>v.color===line.color&&Object.values(v.quantities).some(q=>q>=line.quantity));
      if(!product||!isStorefrontProduct(product)||!variant){
        return {error:ar?'أحد الأصناف أو الكميات المطلوبة لم يعد متاحاً. راجع السلة.':'An item or requested quantity is no longer available. Review your cart.'};
      }
      const identities = daftraVariantIdentities(variant);
      if (identities.some(identity => usedStock.has(identity))) return {error:ar?'في بندين مرتبطين بنفس الصنف في دفترة. احذف البند المكرر من السلة.':'Two lines refer to the same Daftra item. Remove the duplicate from your cart.'};
      identities.forEach(identity => usedStock.add(identity));
    }
  } catch {return {error:ar?'تعذّر التحقق من التوفر حالياً.':'Unable to verify availability right now.'};}
  const {data,error}=await db.rpc('submit_wholesale_order',{p_customer:customer.id,p_key:key,p_delivery:{...delivery,email:customer.email},p_lines:lines});
  if(error||typeof data!=='string'){
    console.error('Order submission failed',{code:error?.code});
    if(error?.message.includes('price_changed'))return {error:ar?'تغيّر سعر أحد الموديلات. حدّث الصفحة وراجع الأسعار قبل إرسال الطلب مجدداً.':'A model price changed. Refresh and review prices before resubmitting.'};
    return {error:error?.message.includes('unavailable_selection')?(ar?'أحد الاختيارات أو الكميات لم يعد متاحاً. حدّث السلة وراجع طلبك.':'A selected variant or quantity is no longer available. Refresh your cart.'):(ar?'تعذّر حفظ الطلب. أعد المحاولة؛ إعادة الإرسال بنفس الصفحة لا تكرر الطلب.':'Unable to save your request. Retry on the same page to avoid duplicates.')};
  }
  revalidatePath('/'+locale+'/account/orders');revalidatePath('/'+locale+'/admin/orders');
  return {orderId:data,placed:lines};
}
export async function updateOrderStatus(locale:string,id:string,form:FormData){
  if(!['ar','en'].includes(locale))throw Error('Invalid locale');
  await requirePermission(locale,'orders.manage');
  const status=String(form.get('status')) as OrderStatus,expected=String(form.get('expectedStatus'));
  const transitions:Record<string,readonly string[]>={pending:['reviewing','cancelled'],reviewing:['quoted','cancelled'],quoted:['completed','cancelled'],completed:[],cancelled:[]};
  if(!ORDER_STATUSES.includes(status)||!transitions[expected]?.includes(status)||!/^[0-9a-f-]{36}$/i.test(id))throw Error('Invalid status transition');
  const db=getSupabaseClient();if(!db)throw Error('Order service unavailable');
  const {data,error}=await db.from('wholesale_orders').update({status,updated_at:new Date().toISOString()}).eq('id',id).eq('status',expected).select('id').maybeSingle();
  if(error||!data)redirect('/'+locale+'/admin/orders/'+id+'?error=1');
  await recordActivity('order.'+status,'order',id);
  revalidatePath('/'+locale+'/account/orders');revalidatePath('/'+locale+'/admin/orders');
  redirect('/'+locale+'/admin/orders/'+id+'?saved=1');
}
