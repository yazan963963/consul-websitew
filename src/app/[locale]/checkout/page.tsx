import WholesaleCart from '@/components/WholesaleCart';
import {getStorefrontProducts} from '@/lib/storefront-products';
import {getCustomer} from '@/lib/customers';
import type {Locale} from '@/i18n/config';
export const dynamic='force-dynamic';
export default async function CheckoutPage({params}:{params:Promise<{locale:Locale}>}){
  const {locale}=await params;
  const [products,customer]=await Promise.all([getStorefrontProducts(),getCustomer()]);
  return <WholesaleCart checkout locale={locale} products={products} customer={customer}/>;
}
