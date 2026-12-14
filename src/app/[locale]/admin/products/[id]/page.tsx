import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import { getCatalogById, getCatalogs, getWarehouses } from "@/lib/data";
import { getProduct } from "@/lib/products";
import { saveProduct } from "@/lib/product-actions";
import InventoryEditor from "@/components/admin/InventoryEditor";
import type { Locale } from "@/i18n/config";
import {priceInput} from '@/lib/money';

export default async function ProductEditor({params,searchParams}:{params:Promise<{locale:Locale;id:string}>;searchParams:Promise<{catalog?:string;error?:string;image?:string}>}) {
  const {locale,id}=await params;
  const access=await requirePermission(locale,id==="new"?"catalogs.create":"catalogs.edit");
  const query=await searchParams;
  const product=id==="new"?null:await getProduct(id);
  if(id!=="new"&&!product)notFound();
  const catalogId=product?.catalog_id??query.catalog;
  const ar=locale==="ar";
  const back=`/${locale}/admin/products`;
  if(!catalogId){
    const catalogs=(await getCatalogs()).filter(c=>!c.id.startsWith("imported-"));
    return <div className="mx-auto max-w-4xl"><h1 className="mb-6 text-2xl">{ar?"اختر الكتالوج الذي ينتمي إليه الموديل":"Choose the model’s catalog"}</h1><div className="grid gap-3 sm:grid-cols-2">{catalogs.map(c=><Link key={c.id} className="rounded-xl border border-(--color-line) p-5 hover:border-(--color-gold)" href={`${back}/new?catalog=${c.id}`}>{ar?c.nameAr:c.nameEn}</Link>)}</div><Link href={back} className="mt-6 inline-block text-(--color-gold)">{ar?"رجوع":"Back"}</Link></div>;
  }
  const catalog=await getCatalogById(catalogId);
  if(!catalog||catalog.id.startsWith("imported-"))notFound();
  const warehouses=(await getWarehouses()).filter(w=>catalog.warehouseIds.includes(w.id));
  const canInventory=access.permissions.includes("catalogs.inventory");
  const images=[...new Set([...(product?.images??[]),...catalog.images.map(i=>i.url)])];
  const initialImage=!product&&typeof query.image==='string'&&catalog.images.some(image=>image.url===query.image)?query.image:null;
  const input="mt-2 w-full rounded-xl border border-(--color-line) bg-(--color-ink) px-4 py-3 outline-none focus:border-(--color-gold)";
  const fields=[['model_code',ar?'كود الموديل':'Model code',product?.model_code],['name_ar',ar?'اسم المنتج بالعربية':'Arabic name',product?.name_ar],['name_en',ar?'اسم المنتج بالإنجليزية':'English name',product?.name_en]];
  const errorText:Record<string,string>=ar?{price:'راجع سعر وحدة البيع؛ حتى منزلتين عشريتين وبحد أقصى 100000 ريال.',invalid:"تحقق من الحقول والكميات ووحدة البيع.",inventory:"تغيير كتالوج المنتج يحتاج صلاحية المخزون.",duplicate:"كود الموديل أو SKU أو الباركود مكرر.",publish:"النشر يحتاج صورة ولوناً واحداً على الأقل، وSKU لكل لون.",save:"تعذر الحفظ. تحقق من عدم تكرار كود الموديل."}:{price:'Check unit price: SAR 0.01–100000, at most two decimals.',invalid:"Check fields, quantities and selling unit.",inventory:"Moving a product requires inventory permission.",duplicate:"Duplicate model, SKU or barcode.",publish:"Publishing requires an image and at least one color, with a SKU per color.",save:"Unable to save. Check for a duplicate model code."};
  return <div className="mx-auto max-w-4xl"><Link className="text-sm text-(--color-gold)" href={back}>{ar?"رجوع للمنتجات":"Back to products"}</Link><h1 className="mt-5 text-3xl">{product?(ar?"تعديل المنتج":"Edit product"):(ar?"إضافة موديل جديد":"Add model")}</h1><p className="my-4 text-sm text-(--color-smoke)">{ar?catalog.nameAr:catalog.nameEn}</p>
    <form action={saveProduct.bind(null,locale,product?.id??null)} className="space-y-6 rounded-2xl border border-(--color-line) bg-(--color-surface) p-6">
      <input type="hidden" name="catalog_id" value={catalog.id}/>
      {initialImage&&<><input type="hidden" name="source_image" value={initialImage}/><input type="hidden" name="after_save" value="images"/></>}
      {initialImage&&<div className="rounded-xl border border-(--color-gold)/30 p-4"><p className="text-sm text-(--color-gold)">{ar?'الصورة المختارة من القسم':'Selected section image'}</p><img src={initialImage} alt={ar?'صورة الموديل المختارة':'Selected model image'} className="mt-3 max-h-64 w-full rounded-lg bg-white object-contain p-2"/><p className="mt-3 text-xs leading-6 text-(--color-smoke)">{ar?'الصورة محددة أدناه تلقائياً. أدخل كود الموديل الصحيح وألوانه وكمياته وسعره. لن يُحفظ أو يُنشر شيء حتى تضغط الحفظ.':'The image is preselected below. Enter the correct model code, colors, stock and price. Nothing is saved or published until you submit the form.'}</p></div>}
      <fieldset className="rounded-xl border border-(--color-gold)/25 p-4"><legend className="px-2 text-(--color-gold)">{ar?'سعر الموديل':'Model price'}</legend><label className="block text-sm">{ar?'سعر وحدة البيع بالريال السعودي':'Price per selling unit (SAR)'}<input type="number" name="unit_price" min="0.01" max="100000" step="0.01" inputMode="decimal" defaultValue={priceInput(product?.price_minor)} className={input} placeholder={ar?'مثال: 125.50':'e.g. 125.50'}/></label><p className="mt-3 text-xs leading-6 text-(--color-smoke)">{ar?'السعر للحقيبة أو الطقم أو الكرتون حسب وحدة البيع المختارة، ويُطبق على جميع ألوان الموديل. اتركه فارغاً لعرض «بانتظار التسعير»؛ الفراغ ليس سعراً صفرياً. هذا سعر المنتجات فقط؛ الضريبة والشحن بحاجة تأكيد منفصل.':'Applies to one piece, set or carton according to the selling unit, across all model colors. Leave blank for “Awaiting pricing”, not a zero price. Tax and shipping require separate confirmation.'}</p>{query.error==='price'&&<p role="alert" className="mt-3 text-sm text-red-400">{ar?'أدخل سعراً من 0.01 إلى 100000 ريال، بمنزلتين عشريتين كحد أقصى.':'Enter SAR 0.01–100000, with at most two decimal places.'}</p>}</fieldset>
      {query.error&&<p role="alert" className="rounded-xl border border-red-400/30 p-4 text-red-300">{errorText[query.error]??errorText.invalid}</p>}
      <div className="grid gap-4 sm:grid-cols-2">{fields.map(([key,label,value])=><label key={key} className="text-sm">{label}<input className={input} name={key} defaultValue={value} maxLength={160} required={key!=="name_en"}/></label>)}</div>
      <div className="grid gap-4 sm:grid-cols-2">{["ar","en"].map(lang=><label key={lang} className="text-sm">{ar?`وصف المنتج (${lang})`:`Description (${lang})`}<textarea className={input} rows={3} name={`description_${lang}`} maxLength={5000} defaultValue={product?.[lang==="ar"?"description_ar":"description_en"]}/></label>)}</div>
      <fieldset className="rounded-xl border border-(--color-gold)/20 p-4"><legend className="px-2 text-(--color-gold)">{ar?"قواعد البيع بالجملة":"Wholesale selling rules"}</legend><p className="mb-4 text-xs text-(--color-smoke)">{ar?"الكميات تُحسب بوحدة البيع: 10 أطقم تعني 10 وحدات بيع، وليس 10 حقائب. الطلب يبدأ من الحد الأدنى ثم يزيد بالمضاعف المحدد.":"Inventory uses the selling unit: 10 sets means 10 selling units. Orders start at the minimum and increase by the specified step."}</p><div className="grid gap-4 sm:grid-cols-2"><label className="text-sm">{ar?"وحدة البيع":"Selling unit"}<select className={input} name="sale_unit" defaultValue={product?.sale_unit??"set"}><option value="piece">{ar?"حقيبة مفردة":"Single piece"}</option><option value="set">{ar?"طقم":"Set"}</option><option value="carton">{ar?"كرتون":"Carton"}</option></select></label>{[['pieces_per_unit',ar?'عدد القطع داخل الوحدة':'Pieces per unit',product?.pieces_per_unit??3],['minimum_order',ar?'الحد الأدنى للطلب (وحدات)':'Minimum order (units)',product?.minimum_order??1],['order_step',ar?'زيادة الطلب كل (وحدات)':'Order step (units)',product?.order_step??1]].map(([key,label,value])=><label key={key} className="text-sm">{label}<input type="number" required min={1} max={1000000} step={1} name={String(key)} defaultValue={value} className={input}/></label>)}</div></fieldset>
      <fieldset><legend className="mb-3 text-sm">{ar?"صور الموديل: اختر الصور التي تخص هذا الموديل فقط":"Model images: choose only images of this model"}</legend><div className="grid max-h-72 gap-3 overflow-auto sm:grid-cols-3">{images.map((url,i)=><label key={url} className="rounded-xl border border-(--color-line) p-2"><img src={url} alt={`${ar?"صورة":"Image"} ${i+1}`} className="aspect-video w-full object-contain"/><span className="mt-2 flex gap-2 text-xs"><input type="checkbox" name="existing_images" value={url} defaultChecked={product?product.images.includes(url):url===initialImage}/>{ar?"استخدام الصورة":"Use image"} {i+1}</span></label>)}</div><label className="mt-4 block text-sm">{ar?"أو ارفع صوراً من جهازك (تستبدل الاختيار الحالي)":"Or upload images (replaces selected images)"}<input type="file" name="images" accept="image/*" multiple className={input}/></label></fieldset>
      {canInventory&&<InventoryEditor initial={product?.inventory??[]} warehouses={warehouses} locale={locale}/>}
      <label className="block text-sm">{ar?"حالة المنتج":"Status"}<select className={input} name="status" defaultValue={product?.status??"draft"}><option value="draft">{ar?"مسودة":"Draft"}</option><option value="published">{ar?"منشور داخل الكتالوج":"Published in catalog"}</option><option value="archived">{ar?"مؤرشف":"Archived"}</option></select></label>
      <button className="rounded-xl bg-(--color-gold) px-7 py-3 font-medium text-(--color-ink)" type="submit">{ar?"حفظ المنتج":"Save product"}</button>
    </form>
  </div>;
}
