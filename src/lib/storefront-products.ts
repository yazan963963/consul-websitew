import 'server-only';
import { getProducts } from './products';
import type { Product } from './products';
import type { CartProduct } from './cart';
import { isDaftraSalesStore } from './daftra-warehouse-scope';

export function verifiedInventory(p: Product, now = Date.now()) {
  return p.inventory.flatMap(variant => {
    const source = variant.daftra;
    if (!source || !/^[1-9][0-9]{0,15}$/.test(source.itemId)) return [];
    const locations = (source.locations ?? [source]).filter(location => {
      const time = Date.parse(location.syncedAt);
      return isDaftraSalesStore(location.storeId) && Number.isFinite(time) && time <= now && now - time <= 48 * 60 * 60 * 1000;
    });
    if (!locations.length) return [];
    const quantities: Record<string, number> = {};
    for (const location of locations) {
      const q = 'quantity' in location ? location.quantity : variant.quantities[location.warehouseId];
      quantities[location.warehouseId] = (quantities[location.warehouseId] ?? 0) + (typeof q === 'number' && Number.isSafeInteger(q) ? Math.max(0, q) : 0);
    }
    return [{ ...variant, quantities }];
  });
}

export function isStorefrontProduct(p: Product) {
  return p.status === 'published' && p.images.some(url => url.trim()) && storefrontProduct(p).colors.some(color => color.available);
}

export function storefrontProduct(p:Product):CartProduct {
  return {id:p.id,model:p.model_code,nameAr:p.name_ar,nameEn:p.name_en||p.name_ar,image:p.images[0]??'',unit:p.sale_unit,minimum:p.minimum_order,step:p.order_step,unitPriceMinor:p.price_minor??null,
    colors:verifiedInventory(p).map(v=>({name:v.color,available:Object.values(v.quantities).some(q=>q>=p.minimum_order)}))};
}
export async function getStorefrontProducts(){return (await getProducts(undefined,'published')).filter(isStorefrontProduct).map(storefrontProduct);}
