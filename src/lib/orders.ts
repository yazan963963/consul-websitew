import 'server-only';
import {getSupabaseClient} from './supabase/client';
export const ORDER_STATUSES=['pending','reviewing','quoted','completed','cancelled'] as const;
export type OrderStatus=typeof ORDER_STATUSES[number];
export interface OrderItem {productId:string;model:string;nameAr:string;nameEn:string;unit:string;piecesPerUnit:number;color:string;quantity:number;unitPriceMinor?:number|null;lineTotalMinor?:number|null}
export interface WholesaleOrder {subtotal_minor?:number|null;currency?:'SAR';id:string;number:number;customer_id:string;status:OrderStatus;created_at:string;updated_at:string;items:OrderItem[];delivery:{business:string;contact:string;phone:string;city:string;address:string;delivery:string;notes:string;email?:string}}
export const orderStatusLabels:Record<OrderStatus,[string,string]>={pending:['طلب جديد','New request'],reviewing:['قيد المراجعة','Under review'],quoted:['تم إرسال عرض السعر','Quote sent'],completed:['مكتمل','Completed'],cancelled:['ملغي','Cancelled']};
export interface OrdersSearch {page?:string;status?:string;q?:string;from?:string;to?:string}
export type OrderSummary=Pick<WholesaleOrder,'id'|'number'|'customer_id'|'status'|'created_at'|'updated_at'|'subtotal_minor'|'currency'>;
export async function getOrdersPage(search:OrdersSearch,customerId?:string){
  const db=getSupabaseClient();if(!db)throw Error('Order service unavailable');
  const text=(value:unknown)=>typeof value==='string'?value.trim():'';
  const rawPage=Number(text(search.page)),page=Number.isSafeInteger(rawPage)&&rawPage>0?Math.min(rawPage,10000):1;
  const status=ORDER_STATUSES.includes(text(search.status) as OrderStatus)?text(search.status):'';
  const rawNumber=text(search.q),number=/^[1-9]\d{0,15}$/.test(rawNumber)&&Number.isSafeInteger(Number(rawNumber))?rawNumber:'';
  const date=(value:unknown)=>{const s=text(value);if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||s.startsWith('0000'))return '';const time=Date.parse(s+'T00:00:00Z');return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===s?s:'';};
  const from=date(search.from),to=date(search.to),size=25;
  let query=db.from('wholesale_orders').select('id,number,customer_id,status,created_at,updated_at,subtotal_minor,currency',{count:'exact'}).order('created_at',{ascending:false}).order('id',{ascending:false});
  // Always apply ownership inside the database query, before pagination/search.
  if(customerId)query=query.eq('customer_id',customerId);
  if(status)query=query.eq('status',status);
  if(number)query=query.eq('number',Number(number));
  if(from)query=query.gte('created_at',from+'T00:00:00+03:00');
  if(to)query=query.lte('created_at',to+'T23:59:59.999999+03:00');
  const {data,error,count}=await query.range((page-1)*size,page*size-1);
  if(error)throw Error('Unable to load orders');
  return {orders:(data??[]) as OrderSummary[],count:count??0,page,totalPages:Math.max(1,Math.ceil((count??0)/size)),filters:{status,q:number,from,to},size};
}
export async function getOrders(customerId?:string){
  const db=getSupabaseClient();if(!db)throw Error('Order service unavailable');
  let query=db.from('wholesale_orders').select('id,number,customer_id,status,created_at,updated_at').order('created_at',{ascending:false}).limit(100);
  if(customerId)query=query.eq('customer_id',customerId);
  const {data,error}=await query;if(error)throw Error('Unable to load orders');
  return data as Pick<WholesaleOrder,'id'|'number'|'customer_id'|'status'|'created_at'|'updated_at'>[];
}
export async function getOrder(id:string,customerId?:string){
  if(!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id))return null;
  const db=getSupabaseClient();if(!db)throw Error('Order service unavailable');
  let query=db.from('wholesale_orders').select('id,number,customer_id,status,created_at,updated_at,items,delivery,subtotal_minor,currency').eq('id',id);
  if(customerId)query=query.eq('customer_id',customerId);
  const {data,error}=await query.maybeSingle();if(error)throw Error('Unable to load order');
  return data as WholesaleOrder|null;
}
