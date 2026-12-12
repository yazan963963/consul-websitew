import {redirect} from 'next/navigation';
import {getCustomer} from '@/lib/customers';
import CustomerAuthForm from '@/components/CustomerAuthForm';
export const dynamic='force-dynamic';
export default async function Register({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<{error?:string}>}){
  const {locale}=await params,query=await searchParams;
  if(await getCustomer())redirect(`/${locale}/account`);
  return <CustomerAuthForm locale={locale} register error={query.error}/>;
}
