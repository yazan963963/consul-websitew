import Link from 'next/link';
import {notFound} from 'next/navigation';
import {requireCustomer} from '@/lib/customers';
import {getOrder} from '@/lib/orders';
import OrderDetail from '@/components/OrderDetail';
export const dynamic='force-dynamic';
export default async function CustomerOrder({params}:{params:Promise<{locale:string;id:string}>}){
  const {locale,id}=await params,customer=await requireCustomer(locale),order=await getOrder(id,customer.id);
  if(!order)notFound();
  return <><OrderDetail order={order} locale={locale}/><Link className="order-no-print mt-6 block text-sm text-(--color-gold)" href={'/'+locale+'/account/orders'}>{locale==='ar'?'كل طلباتي':'All my requests'}</Link></>;
}
