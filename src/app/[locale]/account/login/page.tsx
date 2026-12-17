import {redirect} from 'next/navigation';
import {getCustomer} from '@/lib/customers';
import CustomerAuthForm from '@/components/CustomerAuthForm';
export const dynamic='force-dynamic';
export default async function Login({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<{error?:string;registered?:string;returnTo?:string}>}){
  const {locale}=await params,query=await searchParams;
  const fromCheckout=query.returnTo==='checkout';
  if(await getCustomer())redirect(`/${locale}/${fromCheckout?'checkout':'account'}`);
  return <CustomerAuthForm locale={locale} error={query.error} registered={query.registered==='1'} fromCheckout={fromCheckout}/>;
}
