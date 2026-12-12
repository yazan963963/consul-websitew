import {requirePermission} from '@/lib/auth';
import OrdersList from '@/components/OrdersList';
import type {OrdersSearch} from '@/lib/orders';
export const dynamic='force-dynamic';
export default async function AdminOrders({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<OrdersSearch>}){
  const {locale}=await params;await requirePermission(locale,'orders.view');
  const search=await searchParams,ar=locale==='ar';
  return <div className="mx-auto max-w-6xl"><h1 className="text-3xl font-bold">{ar?'طلبات الجملة':'Wholesale requests'}</h1><p className="mt-3 text-sm leading-7 text-(--color-smoke)">{ar?'بحث ومتابعة لجميع الطلبات، مع إجمالي المنتجات المحفوظ وقت الإرسال. اكتمال الحالة لا يعني تحصيل دفعة إلكترونية.':'Search and follow up all requests, with product subtotals saved at submission. Completion does not indicate online payment.'}</p><OrdersList locale={locale} search={search} admin/></div>;
}
