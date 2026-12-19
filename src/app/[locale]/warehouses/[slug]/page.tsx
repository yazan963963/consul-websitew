import { toPublicCatalog } from "@/lib/public-catalog";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Building2, Layers3, MapPin } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { getCatalogsByWarehouse, getWarehouseBySlug, getWarehouses } from "@/lib/data";
import { getDictionary } from "@/i18n/getDictionary";
import CatalogGrid from "@/components/CatalogGrid";
import StoreBreadcrumbs from "@/components/StoreBreadcrumbs";

export default async function WarehousePage({params}:{params:Promise<{locale:Locale;slug:string}>}) {
  const {locale,slug}=await params;
  const warehouse=await getWarehouseBySlug(slug);
  if(!warehouse) notFound();
  const [catalogs,warehouses,dict]=await Promise.all([getCatalogsByWarehouse(warehouse.id),getWarehouses(),getDictionary(locale)]);
  const ar=locale==="ar",name=ar?warehouse.nameAr:warehouse.nameEn;
  return <div className="catalog-edition">
    <section className="catalog-edition-hero border-b border-(--color-line) px-4 pb-6 pt-5 md:px-8 md:pb-12">
      <div className="relative mx-auto max-w-7xl">
        <StoreBreadcrumbs locale={locale} items={[{label:ar?"المستودعات":"Locations",href:`/${locale}/warehouses`},{label:name}]}/>
        <div className="mt-7 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-3 inline-flex items-center gap-2 text-xs text-(--color-gold)"><Building2 size={15}/>{ar?"مستودع CONSUL":"CONSUL warehouse"}</p>
            <h1 className="text-3xl font-semibold leading-tight text-(--color-gold) md:text-5xl">{name}</h1>
            <p className="mt-4 flex flex-wrap items-center gap-2 text-sm text-(--color-bone)"><MapPin size={15} className="text-(--color-gold)"/>{ar?warehouse.cityAr:warehouse.cityEn}<span aria-hidden="true">·</span><Layers3 size={15} className="text-(--color-gold)"/>{catalogs.length} {ar?"كتالوج":"catalogs"}</p>
          </div>
          <Link href={`/${locale}/catalogs`} className="rounded-lg border border-(--color-line) px-4 py-2.5 text-sm text-(--color-bone) hover:border-(--color-gold)">{ar?"مكتبة الكتالوجات":"Catalog library"}</Link>
        </div>
        {warehouses.length>1&&<nav aria-label={ar?"التنقل بين المستودعات":"Switch warehouse"} className="mt-6 flex flex-wrap gap-2">
          {warehouses.map(w=>w.id===warehouse.id
            ?<span key={w.id} aria-current="page" className="rounded-full border border-(--color-gold)/50 bg-(--color-gold)/10 px-4 py-2 text-xs text-(--color-gold)">{ar?w.cityAr:w.cityEn}</span>
            :<Link key={w.id} href={`/${locale}/warehouses/${w.slug}`} className="rounded-full border border-(--color-line) px-4 py-2 text-xs text-(--color-bone) hover:border-(--color-gold)">{ar?w.cityAr:w.cityEn}</Link>)}
        </nav>}
      </div>
    </section>
    {catalogs.length>0?<CatalogGrid catalogs={catalogs.map(toPublicCatalog)} categories={[]} locale={locale} dict={dict} title={ar?"كتالوجات المستودع":"Warehouse catalogs"} hideCategories/>:<div className="mx-auto max-w-7xl px-5 py-12 md:px-8">
      <div className="rounded-2xl border border-dashed border-(--color-line) p-8 text-center">
        <Layers3 size={25} className="mx-auto text-(--color-gold)"/>
        <p className="mt-4 text-(--color-bone)">{ar?"ما في كتالوجات منشورة لهذا المستودع حالياً.":"This warehouse has no published catalogs yet."}</p>
        <Link href={`/${locale}/catalogs`} className="mt-4 inline-block text-sm text-(--color-gold) underline underline-offset-4">{ar?"تصفح كل الكتالوجات":"Browse all catalogs"}</Link>
      </div>
    </div>}
  </div>;
}
