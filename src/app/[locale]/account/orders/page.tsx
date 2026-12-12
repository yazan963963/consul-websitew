import Link from 'next/link';
import {requireCustomer} from '@/lib/customers';
import OrdersList from '@/components/OrdersList';
import type {OrdersSearch} from '@/lib/orders';
export const dynamic='force-dynamic';
export default async function CustomerOrders({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<OrdersSearch>}){
  const {locale}=await params,customer=await requireCustomer(locale),search=await searchParams,ar=locale==='ar';
  return <><h1 className="text-3xl font-bold">{ar?'طلبات الجملة':'Wholesale requests'}</h1><p className="mt-3 text-sm leading-7 text-(--color-bone)">{ar?'تابع كل طلباتك وابحث برقم الطلب أو الحالة أو التاريخ. الأسعار المعروضة محفوظة وقت إرسال الطلب، ولا تشمل ضريبة أو شحناً مؤكداً.':'Track all your requests by number, status or date. Displayed product prices are saved at submission; tax and shipping are separate.'}</p><OrdersList locale={locale} search={search} customerId={customer.id}/><Link href={'/'+locale+'/catalogs'} className="mt-6 inline-block text-sm text-(--color-gold)">{ar?'استعرض الكتالوجات':'Browse catalogs'}</Link></>;
}
