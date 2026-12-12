import Link from 'next/link';
import {requireCustomer} from '@/lib/customers';
import {getOrders,orderStatusLabels} from '@/lib/orders';
export const dynamic='force-dynamic';
export default async function CustomerOrders({params}:{params:Promise<{locale:string}>}){
  const {locale}=await params,customer=await requireCustomer(locale),orders=await getOrders(customer.id),ar=locale==='ar';
  return <><h1 className="text-3xl font-bold">{ar?'طلبات الجملة':'Wholesale requests'}</h1><p className="mt-3 text-sm text-(--color-bone)">{ar?'آخر 100 طلب؛ الأسعار والدفع تخضع لتأكيد فريق المبيعات.':'Latest 100 requests; pricing and payment require sales confirmation.'}</p><div className="my-6 space-y-3">{orders.map(o=><Link key={o.id} href={'/'+locale+'/account/orders/'+o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-(--color-line) p-4"><span>{ar?'طلب رقم ':'Request #'}{o.number}</span><span className="text-sm text-(--color-gold)">{orderStatusLabels[o.status][ar?0:1]}</span><span className="text-xs text-(--color-bone)">{new Date(o.created_at).toLocaleDateString(ar?'ar-SA':'en-GB',{calendar:'gregory',timeZone:'Asia/Riyadh'})}</span></Link>)}{!orders.length&&<p className="py-10 text-center text-(--color-bone)">{ar?'لم ترسل أي طلب بعد.':'No requests submitted yet.'}</p>}</div><Link href={'/'+locale+'/catalogs'} className="text-sm text-(--color-gold)">{ar?'استعرض الكتالوجات':'Browse catalogs'}</Link></>;
}
