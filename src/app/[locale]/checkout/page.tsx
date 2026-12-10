import WholesaleCart from '@/components/WholesaleCart';
import {getStorefrontProducts} from '@/lib/storefront-products';
import type {Locale} from '@/i18n/config';
export const dynamic='force-dynamic';
export default async function CheckoutPage({params}:{params:Promise<{locale:Locale}>}){
  const {locale}=await params;
  return <WholesaleCart checkout locale={locale} products={await getStorefrontProducts()}/>;
}
