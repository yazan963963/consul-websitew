import 'server-only';
import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {getSupabaseClient} from './supabase/client';

export const CUSTOMER_COOKIE='consul-customer-token';
export interface WholesaleCustomer {
  id:string;email:string;business_name:string;contact_name:string;phone:string;city:string;
  status:'pending'|'approved'|'suspended';created_at:string;
}
export async function getCustomer():Promise<WholesaleCustomer|null>{
  const token=(await cookies()).get(CUSTOMER_COOKIE)?.value;
  if(!token)return null;
  const db=getSupabaseClient();if(!db)return null;
  const {data,error}=await db.auth.getUser(token);
  if(error||!data.user?.email_confirmed_at)return null;
  const result=await db.from('wholesale_customers').select('id,email,business_name,contact_name,phone,city,status,created_at').eq('id',data.user.id).maybeSingle();
  if(result.error)throw new Error('Customer account temporarily unavailable');
  return result.data as WholesaleCustomer|null;
}
export async function requireCustomer(locale:string){
  const customer=await getCustomer();
  if(!customer)redirect(`/${locale}/account/login`);
  return customer;
}
