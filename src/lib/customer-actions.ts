'use server';
import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {getSupabaseAuthClient,getSupabaseClient} from './supabase/client';
import {CUSTOMER_COOKIE} from './customers';
import {requirePermission} from './auth';
import {recordActivity} from './activity';

function base(locale:string){if(locale!=='ar'&&locale!=='en')throw new Error('Invalid locale');return `/${locale}/account`;}
function emailValue(form:FormData){return String(form.get('email')??'').trim().toLowerCase();}
function validEmail(value:string){return value.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);}
async function setSession(token:string,expires:number){
  (await cookies()).set(CUSTOMER_COOKIE,token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:Math.min(Math.max(expires,0),3600)});
}
export async function registerCustomer(locale:string,form:FormData){
  const path=base(locale),email=emailValue(form),password=String(form.get('password')??'');
  const fields=Object.fromEntries(['business_name','contact_name','phone','city'].map(key=>[key,String(form.get(key)??'').trim()]));
  if(!validEmail(email)||password.length<12||password.length>128||password!==String(form.get('confirmation')??'')||form.get('previewConsent')!=='on'||
    fields.business_name.length<2||fields.business_name.length>160||fields.contact_name.length<2||fields.contact_name.length>160||fields.city.length<2||fields.city.length>120||!/^\+?[0-9 ()-]{7,25}$/.test(fields.phone))redirect(`${path}/register?error=invalid`);
  const client=getSupabaseAuthClient(),db=getSupabaseClient();if(!client||!db)redirect(`${path}/register?error=service`);
  const siteUrl=process.env.NEXT_PUBLIC_SITE_URL;
  if(!siteUrl)redirect(`${path}/register?error=service`);
  const {data,error}=await client.auth.signUp({email,password,options:{emailRedirectTo:`${siteUrl}${path}/login?confirmed=1`,data:{account_type:'wholesale_customer',...fields}}});
  if(error){console.error('Customer registration rejected',{code:error.code,status:error.status});const reason=error.status===429?'rate':'account';redirect(`${path}/register?error=${reason}`);}
  // Supabase may deliberately return a decoy success for an existing email.
  // Only announce receipt after verifying the trigger actually stored the row.
  if(!data.user?.id)redirect(`${path}/register?error=account`);
  const saved=await db.from('wholesale_customers').select('id').eq('id',data.user.id).maybeSingle();
  if(saved.error){console.error('Customer registration persistence check failed',{code:saved.error.code});redirect(`${path}/register?error=service`);}
  if(!saved.data)redirect(`${path}/register?error=account`);
  // With confirmations disabled by the provider, the account still needs manual
  // business approval. No customer is ever placed in the admin profiles table.
  if(data.session&&data.user?.email_confirmed_at){await setSession(data.session.access_token,data.session.expires_in);redirect(`${path}?registered=1`);}
  redirect(`${path}/login?registered=1`);
}
export async function loginCustomer(locale:string,form:FormData){
  const path=base(locale),email=emailValue(form),password=String(form.get('password')??'');
  const fromCheckout=form.get('returnTo')==='checkout';
  const loginError=(reason:string)=>`${path}/login?error=${reason}${fromCheckout?'&returnTo=checkout':''}`;
  if(!validEmail(email)||!password||password.length>128)redirect(loginError('invalid'));
  const client=getSupabaseAuthClient(),db=getSupabaseClient();
  if(!client||!db)redirect(loginError('service'));
  const {data,error}=await client.auth.signInWithPassword({email,password});
  if(error||!data.session||!data.user.email_confirmed_at)redirect(loginError('credentials'));
  const result=await db.from('wholesale_customers').select('id,status').eq('id',data.user.id).maybeSingle();
  if(result.error)redirect(loginError('service'));
  if(!result.data)redirect(loginError('credentials'));
  await setSession(data.session.access_token,data.session.expires_in);
  redirect(fromCheckout?`/${locale}/checkout`:path);
}
export async function logoutCustomer(locale:string){
  const path=base(locale);(await cookies()).delete(CUSTOMER_COOKIE);redirect(`${path}/login`);
}
export async function reviewCustomer(locale:string,id:string,form:FormData){
  base(locale);
  const access=await requirePermission(locale,'customers.manage');
  const status=String(form.get('status')??'');
  if(!['pending','approved','suspended'].includes(status)||!/^[0-9a-f-]{36}$/i.test(id))throw new Error('Invalid customer review');
  const db=getSupabaseClient();if(!db)throw new Error('Customer database unavailable');
  const {data,error}=await db.from('wholesale_customers').update({status,reviewed_by:access.userId,reviewed_at:new Date().toISOString()}).eq('id',id).select('id').single();
  if(error||!data)redirect(`/${locale}/admin/customers?error=1`);
  await recordActivity(`customer.${status}`,'customer',id);
  revalidatePath(`/${locale}/admin/customers`);revalidatePath(`/${locale}/account`);
  redirect(`/${locale}/admin/customers?saved=1`);
}
