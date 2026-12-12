import 'server-only';
import { getProducts } from './products';
import type { Product } from './products';
import type { CartProduct } from './cart';

export function storefrontProduct(p:Product):CartProduct {
  return {id:p.id,model:p.model_code,nameAr:p.name_ar,nameEn:p.name_en||p.name_ar,image:p.images[0]??'',unit:p.sale_unit,minimum:p.minimum_order,step:p.order_step,unitPriceMinor:p.price_minor??null,
    colors:p.inventory.map(v=>({name:v.color,available:Object.values(v.quantities).some(q=>q>0)}))};
}
export async function getStorefrontProducts(){return (await getProducts()).filter(p=>p.status==='published').map(storefrontProduct);}
