import Link from "next/link";
import { Package, Plus, Pencil } from "lucide-react";
import { requirePermission } from "@/lib/auth";
import { getProducts } from "@/lib/products";
import { getCatalogs } from "@/lib/data";
import type { Locale } from "@/i18n/config";
import { buttonVariants } from "@/components/ui/button";
import {formatMoney} from '@/lib/money';

export default async function ProductsPage({params, searchParams}:{params:Promise<{locale:Locale}>;searchParams:Promise<{saved?:string}>}) {
  const {locale}=await params;
  const access=await requirePermission(locale,"catalogs.view");
  const [products,catalogs,query]=await Promise.all([getProducts(),getCatalogs(),searchParams]);
  const ar=locale==="ar";
  const unitNames=ar?{piece:"حقيبة",set:"طقم",carton:"كرتون"}:{piece:"Piece",set:"Set",carton:"Carton"};
  return <div className="mx-auto max-w-7xl">
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs text-(--color-gold)">{ar?"تجهيز منصة الجملة":"Wholesale preparation"}</p><h1 className="mt-2 text-3xl">{ar?"المنتجات والموديلات":"Products & models"}</h1><p className="mt-3 text-sm text-(--color-smoke)">{ar?"سعر مستقل لكل موديل حسب وحدة البيع. طلبات المراجعة مفعّلة، والدفع الإلكتروني غير مفعّل.":"Set one price per model and selling unit. Review requests are enabled; online payment is disabled."}</p></div>{access.permissions.includes("catalogs.create")&&<Link className={buttonVariants()} href={`/${locale}/admin/products/new`}><Plus size={16}/>{ar?"إضافة منتج":"Add product"}</Link>}</div>
    <Link href={'/'+locale+'/admin/products/link-images'} className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-(--color-gold)/30 bg-(--color-gold)/5 p-4 text-sm text-(--color-gold)"><span>{ar?'ربط صور الأقسام بالموديلات وتجهيز الألوان والأسعار':'Link section images to models, colors and prices'}</span><span aria-hidden="true">←</span></Link>
    {query.saved&&<p role="status" className="mb-5 rounded-xl border border-emerald-400/30 p-4 text-emerald-400">{ar?"تم حفظ المنتج بنجاح":"Product saved"}</p>}
    <div className="overflow-x-auto rounded-2xl border border-(--color-line) bg-(--color-surface)"><table className="w-full text-start text-sm"><thead><tr>{(ar?["الموديل","المنتج / الكتالوج","وحدة البيع","سعر الوحدة (ر.س)","الحد الأدنى / مضاعفات الطلب","الحالة",""]:["Model","Product / catalog","Unit","Unit price (SAR)","Minimum / step","Status",""]).map((name,i)=><th key={i} className="p-4 text-start text-xs text-(--color-smoke)">{name}</th>)}</tr></thead><tbody>{products.map(product=><tr key={product.id} className="border-t border-(--color-line)"><td className="p-4 font-mono">{product.model_code}</td><td className="p-4"><p>{ar?product.name_ar:product.name_en||product.name_ar}</p><p className="mt-1 text-xs text-(--color-smoke)">{catalogs.find(c=>c.id===product.catalog_id)?.[ar?"nameAr":"nameEn"]}</p></td><td className="p-4">{unitNames[product.sale_unit]} · {product.pieces_per_unit} {ar?"قطعة":"pieces"}</td><td className="p-4 text-(--color-gold)">{product.price_minor==null?(ar?'بانتظار التسعير':'Awaiting pricing'):formatMoney(product.price_minor,locale)}</td><td className="p-4">{product.minimum_order} / {product.order_step}</td><td className="p-4 text-(--color-gold)">{ar?({draft:"مسودة",published:"منشور",archived:"مؤرشف"}[product.status]):product.status}</td><td className="p-4">{access.permissions.includes("catalogs.edit")&&<Link aria-label={ar?`تعديل ${product.name_ar}`:`Edit ${product.name_en}`} href={`/${locale}/admin/products/${product.id}`}><Pencil size={16}/></Link>}</td></tr>)}</tbody></table>{!products.length&&<div className="p-14 text-center"><Package className="mx-auto text-(--color-gold)"/><p className="mt-4">{ar?"ابدأ بإضافة أول موديل داخل كتالوجه الصحيح":"Add your first model to its existing catalog"}</p><p className="mt-2 text-sm text-(--color-smoke)">{ar?"الكتالوجات الحالية محفوظة؛ لم نحول صور المجموعات إلى منتجات تلقائياً.":"Existing catalogs remain intact. Collection images have not been automatically converted to products."}</p></div>}</div>
  </div>;
}
