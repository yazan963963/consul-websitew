import { getProducts } from "@/lib/products";
import { toPublicAvailability } from "@/lib/public-catalog";
import InventoryDisplay from "./InventoryDisplay";
import ProductPurchase from "./ProductPurchase";
import { storefrontProduct } from "@/lib/storefront-products";
import type { Locale } from "@/i18n/config";
import type { Warehouse } from "@/lib/types";

export default async function ProductModels({catalogId,warehouses,locale}:{catalogId:string;warehouses:Warehouse[];locale:Locale}) {
  const products=(await getProducts(catalogId)).filter(p=>p.status==="published");
  if(!products.length)return null;
  const ar=locale==="ar";
  const units=ar?{piece:"حقيبة",set:"طقم",carton:"كرتون"}:{piece:"piece",set:"set",carton:"carton"};
  return <section id="models" className="mt-12 space-y-8 scroll-mt-24"><h2 className="text-2xl text-(--color-ivory)">{ar?"موديلات المجموعة":"Collection models"}</h2>{products.map(product=><article id={`model-${product.model_code.toLowerCase()}`} key={product.id} className="scroll-mt-24 rounded-3xl border border-(--color-line) bg-(--color-surface)/50 p-5 sm:p-7">
    <p className="font-mono text-xs text-(--color-gold)">{product.model_code}</p><h3 className="mt-2 text-2xl">{ar?product.name_ar:product.name_en||product.name_ar}</h3>
    <p className="mt-4 whitespace-pre-line text-sm leading-7 text-(--color-bone)">{ar?product.description_ar:product.description_en}</p>
    <div className="my-5 flex flex-wrap gap-3 text-xs text-(--color-bone)"><span className="rounded-full border border-(--color-line) px-4 py-2">{ar?"وحدة البيع: ":"Selling unit: "}{units[product.sale_unit]} · {product.pieces_per_unit} {ar?"قطعة":"pieces"}</span><span className="rounded-full border border-(--color-line) px-4 py-2">{ar?"الحد الأدنى للطلب: ":"Minimum order: "}{product.minimum_order} {units[product.sale_unit]}</span><span className="rounded-full border border-(--color-line) px-4 py-2">{ar?"زيادة الطلب كل: ":"Order step: "}{product.order_step} {units[product.sale_unit]}</span></div>
    <div className="mb-6 grid gap-3 sm:grid-cols-2">{product.images.map((url,i)=><a key={url} href={url} target="_blank" rel="noopener noreferrer" aria-label={ar?`فتح صورة ${product.name_ar} ${i+1}`:`Open ${product.name_en} image ${i+1}`} className="overflow-hidden rounded-2xl border border-(--color-line) bg-white"><img src={url} alt={`${ar?product.name_ar:product.name_en} ${i+1}`} loading="lazy" className="aspect-video w-full object-contain"/></a>)}</div>
    <InventoryDisplay inventory={toPublicAvailability(product.inventory,warehouses.map(w=>w.id))} warehouses={warehouses} locale={locale}/>
    <ProductPurchase product={storefrontProduct(product)} locale={locale}/>
  </article>)}</section>;
}
