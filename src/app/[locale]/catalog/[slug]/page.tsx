import { toPublicAvailability } from "@/lib/public-catalog";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { Locale } from "@/i18n/config";
import { localeMeta } from "@/i18n/config";
import { getDictionary } from "@/i18n/getDictionary";
import { getCatalogBySlug, getCatalogs, getWarehouses } from "@/lib/data";
import CatalogViewer from "@/components/CatalogViewer";
import InventoryDisplay from "@/components/InventoryDisplay";
import ProductModels from "@/components/ProductModels";
import ShareMenu from "@/components/ShareMenu";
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

  const name = locale === "ar" ? catalog.nameAr : catalog.nameEn;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const shareUrl = `${siteUrl}/${locale}/catalog/${catalog.slug}`;

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 md:px-8 md:py-14">
      <div className="mb-8 flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-(--color-gold)">{locale==="ar"?"مكتبة CONSUL / الكتالوج":"CONSUL LIBRARY / CATALOG"}</p>
          <h1 className="mt-3 font-(family-name:--font-display) text-3xl md:text-4xl text-(--color-ivory)">{name}</h1>
          <p className="mt-2 text-sm text-(--color-bone)">
            {catalog.images.length} {locale === "ar" ? "صورة" : "images"} · {dict.catalog.updated}{" "}
            {formatDate(catalog.updatedAt, locale)}
          </p>
        </div>
        <ShareMenu url={shareUrl} title={name} pdfUrl={catalog.pdfUrl} dict={dict} />
      </div>

      <CatalogViewer images={catalog.images} dict={dict} dir={localeMeta[locale].dir} />
      <details className="mt-6 rounded-xl border border-(--color-line) p-4"><summary className="cursor-pointer text-sm text-(--color-bone)">{locale==="ar"?"ألوان المجموعة وتوفرها":"Collection colors & availability"}</summary><div className="mt-4"><InventoryDisplay inventory={toPublicAvailability(catalog.inventory, catalog.warehouseIds)} warehouses={warehouses.filter((warehouse)=>catalog.warehouseIds.includes(warehouse.id))} locale={locale}/></div></details>
      {!catalog.id.startsWith("imported-") && <ProductModels catalogId={catalog.id} warehouses={warehouses.filter(w=>catalog.warehouseIds.includes(w.id))} locale={locale}/>}
    </div>
  );
}
