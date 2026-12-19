import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowDown, Images, MapPin } from "lucide-react";
import type { Metadata } from "next";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/getDictionary";
import { getCatalogBySlug, getCatalogs, getWarehouses } from "@/lib/data";
import {getProducts} from '@/lib/products';
import {isStorefrontProduct} from '@/lib/storefront-products';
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
  const products=/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(catalog.id)?(await getProducts(catalog.slug.startsWith('daftra-import-') ? undefined : catalog.id,'published')).filter(isStorefrontProduct):[];

  const ar = locale === "ar";
  const name = ar ? catalog.nameAr : catalog.nameEn;
  const locations = warehouses.filter(w => catalog.warehouseIds.includes(w.id));
  const hasEntries = products.some(p => p.catalog_id === catalog.id);
  // Legacy catalog sheets remain viewable, but never become purchasable items.
  const previewImages = hasEntries ? [] : catalog.images;
  const hasContent = hasEntries || previewImages.length > 0;

  return (
    <>
      <section className="catalog-edition catalog-edition-hero border-b border-(--color-line) px-4 pb-6 pt-5 md:px-8 md:pb-12">
        <div className="mx-auto max-w-7xl">
          <StoreBreadcrumbs locale={locale} items={[{label:ar?"الكتالوجات":"Catalogs",href:`/${locale}/catalogs`},{label:name}]}/>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-3 sm:mt-7 sm:gap-5">
            <div className="min-w-0">
              <p className="section-kicker">CONSUL / COLLECTION</p>
              <h1 dir="auto" className="mt-2 break-words text-2xl font-semibold leading-tight text-(--color-gold) sm:text-3xl md:text-5xl">{name}</h1>
              <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-(--color-bone)">
                {previewImages.length > 0 && <><Images size={15} aria-hidden="true" className="text-(--color-gold)"/>{previewImages.length} {ar?"صورة":"images"} · </>}{dict.catalog.updated} {formatDate(catalog.updatedAt, locale)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {hasContent&&<a href="#models" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-(--color-gold) px-4 py-2 text-sm font-semibold text-(--color-ink)"><ArrowDown size={15} aria-hidden="true"/>{hasEntries?(ar?"تصفح الموديلات":"Browse models"):(ar?"شوف صور الكتالوج":"View catalog photos")}</a>}
              <ShareMenu url={`/${locale}/catalog/${catalog.slug}`} title={name} pdfUrl={catalog.pdfUrl} dict={dict} locale={locale}/>
            </div>
          </div>
          {locations.length>0&&<div className="mt-6 flex flex-wrap gap-2">{locations.map(w=><Link key={w.id} href={`/${locale}/warehouses/${w.slug}`} className="inline-flex items-center gap-2 rounded-full border border-(--color-line) px-3 py-2 text-xs text-(--color-bone) hover:border-(--color-gold)"><MapPin size={13} className="text-(--color-gold)"/>{ar?w.cityAr:w.cityEn}</Link>)}</div>}
        </div>
      </section>
      <div className="catalog-models-surface flow-root">
        <div className="mx-auto max-w-7xl px-4 pb-10 md:px-8 md:pb-14">
          <ProductModels products={products} images={previewImages} warehouses={locations} locale={locale} catalogId={catalog.id}/>
          {!hasContent&&<p className="mx-auto mt-8 max-w-3xl rounded-xl border border-dashed border-(--color-line) p-6 text-center text-sm text-(--color-bone)">{ar?"ما في موديلات أو صور للعرض بهالقسم حاليًا.":"There are no models or photos to browse in this collection yet."}</p>}
        </div>
      </div>
    </>
  );
}
