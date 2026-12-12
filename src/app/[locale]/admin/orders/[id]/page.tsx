import {notFound} from 'next/navigation';
import {requirePermission} from '@/lib/auth';
import {getOrder,orderStatusLabels,type OrderStatus} from '@/lib/orders';
import {updateOrderStatus} from '@/lib/order-actions';
import OrderDetail from '@/components/OrderDetail';
export const dynamic='force-dynamic';
export default async function AdminOrder({params,searchParams}:{params:Promise<{locale:string;id:string}>;searchParams:Promise<{error?:string;saved?:string}>}){
  const {locale,id}=await params,access=await requirePermission(locale,'orders.view'),order=await getOrder(id),query=await searchParams,ar=locale==='ar';
  if(!order)notFound();
  const next:Record<OrderStatus,OrderStatus[]>={pending:['reviewing','cancelled'],reviewing:['quoted','cancelled'],quoted:['completed','cancelled'],completed:[],cancelled:[]};
  return <div className="mx-auto max-w-5xl">{query.error&&<p role="alert" className="mb-5 text-red-400">{ar?'تعذر التحديث أو تغيرت الحالة؛ حدّث الصفحة.':'Update failed or status changed. Refresh this page.'}</p>}{query.saved&&<p role="status" className="mb-5 text-emerald-400">{ar?'تم حفظ الحالة':'Status saved'}</p>}<OrderDetail order={order} locale={locale}/>{access.permissions.includes('orders.manage')&&next[order.status].length>0&&<form action={updateOrderStatus.bind(null,locale,id)} className="mt-6 flex flex-wrap gap-3 rounded-xl border border-(--color-line) p-4"><input type="hidden" name="expectedStatus" value={order.status}/><select name="status" aria-label={ar?'الحالة الجديدة':'New status'} className="rounded-lg border border-(--color-line) bg-(--color-ink) p-3">{next[order.status].map(s=><option key={s} value={s}>{orderStatusLabels[s][ar?0:1]}</option>)}</select><button className="rounded-lg bg-(--color-gold) px-5 text-(--color-ink)">{ar?'حفظ الحالة':'Save status'}</button></form>}</div>;
}
