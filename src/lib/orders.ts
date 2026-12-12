import 'server-only';
import {getSupabaseClient} from './supabase/client';
export const ORDER_STATUSES=['pending','reviewing','quoted','completed','cancelled'] as const;
export type OrderStatus=typeof ORDER_STATUSES[number];
export interface OrderItem {productId:string;model:string;nameAr:string;nameEn:string;unit:string;piecesPerUnit:number;color:string;quantity:number;unitPriceMinor?:number|null;lineTotalMinor?:number|null}
export interface WholesaleOrder {subtotal_minor?:number|null;currency?:'SAR';id:string;number:number;customer_id:string;status:OrderStatus;created_at:string;updated_at:string;items:OrderItem[];delivery:{business:string;contact:string;phone:string;city:string;address:string;delivery:string;notes:string;email?:string}}
export const orderStatusLabels:Record<OrderStatus,[string,string]>={pending:['طلب جديد','New request'],reviewing:['قيد المراجعة','Under review'],quoted:['تم إرسال عرض السعر','Quote sent'],completed:['مكتمل','Completed'],cancelled:['ملغي','Cancelled']};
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
