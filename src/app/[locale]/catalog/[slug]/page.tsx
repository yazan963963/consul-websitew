import { toPublicAvailability } from "@/lib/public-catalog";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowDown, Images, MapPin, ShoppingBag } from "lucide-react";
import type { Metadata } from "next";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/getDictionary";
import { getCatalogBySlug, getCatalogs, getWarehouses } from "@/lib/data";
import {getProducts} from '@/lib/products';
import InventoryDisplay from "@/components/InventoryDisplay";
import ProductModels from "@/components/ProductModels";
import ShareMenu from "@/components/ShareMenu";
import StoreBreadcrumbs from "@/components/StoreBreadcrumbs";
import { formatDate } from "@/lib/utils";

// Keep independently managed product models fresh alongside catalog content.
export const revalidate = 60;

export async function generateStaticParams() {
  const catalogs = await getCatalogs();
  return catalogs.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const catalog = await getCatalogBySlug(slug);
  if (!catalog) return {};
  const name = locale === "ar" ? catalog.nameAr : catalog.nameEn;
  return {
    title: name,
    description: `${name} — CONSUL`,
    openGraph: { images: [catalog.coverUrl] },
  };
}

export default async function CatalogPage({
  params,
}: {
  params: Promise<{ locale: Locale; slug: string }>;
}) {
  const { locale, slug } = await params;
  const [dict, catalog, warehouses] = await Promise.all([getDictionary(locale), getCatalogBySlug(slug), getWarehouses()]);

  if (!catalog) notFound();
  const products=/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(catalog.id)?(await getProducts(catalog.id)).filter(product=>product.status==='published'):[];

  const ar = locale === "ar";
  const name = ar ? catalog.nameAr : catalog.nameEn;
  const locations = warehouses.filter(w => catalog.warehouseIds.includes(w.id));
  const hasEntries = products.length > 0 || catalog.images.length > 0;

  return (
    <>
      <section className="store-hero border-b border-(--color-line) px-5 pb-8 pt-6 md:px-8 md:pb-12">
        <div className="mx-auto max-w-7xl">
          <StoreBreadcrumbs locale={locale} items={[{label:ar?"الكتالوجات":"Catalogs",href:`/${locale}/catalogs`},{label:name}]}/>
          <div className="mt-7 flex flex-wrap items-end justify-between gap-5">
            <div className="min-w-0">
              <p className="section-kicker">CONSUL / COLLECTION</p>
              <h1 className="mt-3 text-3xl font-semibold leading-tight md:text-5xl">{name}</h1>
              <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-(--color-bone)">
                <Images size={15} className="text-(--color-gold)"/>{catalog.images.length} {ar?"صورة":"images"} · {dict.catalog.updated} {formatDate(catalog.updatedAt, locale)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {hasEntries&&<a href="#models" className="inline-flex items-center gap-2 rounded-full bg-(--color-gold) px-4 py-2 text-sm font-semibold text-(--color-ink)"><ArrowDown size={15}/>{ar?"تصفح الموديلات":"Browse models"}</a>}
              <ShareMenu url={`/${locale}/catalog/${catalog.slug}`} title={name} pdfUrl={catalog.pdfUrl} dict={dict} locale={locale}/>
            </div>
          </div>
          {locations.length>0&&<div className="mt-6 flex flex-wrap gap-2">{locations.map(w=><Link key={w.id} href={`/${locale}/warehouses/${w.slug}`} className="inline-flex items-center gap-2 rounded-full border border-(--color-line) px-3 py-2 text-xs text-(--color-bone) hover:border-(--color-gold)"><MapPin size={13} className="text-(--color-gold)"/>{ar?w.cityAr:w.cityEn}</Link>)}</div>}
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-5 pb-10 md:px-8 md:pb-14">
        {products.length>0&&<p className="mx-auto mt-6 flex max-w-3xl items-start gap-3 rounded-xl border border-(--color-gold)/20 bg-(--color-gold)/5 p-4 text-sm leading-6 text-(--color-bone)"><ShoppingBag size={17} className="mt-0.5 shrink-0 text-(--color-gold)"/>{ar?"حدد الكمية المطلوبة لكل لون، وبعدها أضف الألوان المختارة للسلة دفعة واحدة.":"Set a quantity for each color you want, then add all selected colors to your cart together."}</p>}
        <ProductModels products={products} images={catalog.images} warehouses={locations} locale={locale}/>
        {!hasEntries&&<p className="mx-auto mt-8 max-w-3xl rounded-xl border border-dashed border-(--color-line) p-6 text-center text-sm text-(--color-bone)">{ar?"لا توجد صور أو موديلات منشورة في هذا الكتالوج حالياً.":"There are no published images or models in this catalog yet."}</p>}
        {catalog.inventory.length>0&&locations.length>0&&<details className="mx-auto mt-8 max-w-3xl rounded-xl border border-(--color-line) p-4"><summary className="cursor-pointer text-sm text-(--color-bone)">{ar?"ألوان المجموعة وتوفرها":"Collection colors & availability"}</summary><div className="mt-4"><InventoryDisplay inventory={toPublicAvailability(catalog.inventory, catalog.warehouseIds)} warehouses={locations} locale={locale}/></div></details>}
      </div>
    </>
  );
}
