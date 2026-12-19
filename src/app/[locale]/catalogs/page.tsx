import { toPublicCatalog } from "@/lib/public-catalog";
import CatalogGrid from "@/components/CatalogGrid";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/getDictionary";
import { getCatalogs, getCategories, getSiteSettings,getWarehouses } from "@/lib/data";

export default async function CatalogsPage({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  const [dict, catalogs, categories, settings,warehouses] = await Promise.all([
    getDictionary(locale),
    getCatalogs(),
    getCategories(),
    getSiteSettings(),
    getWarehouses(),
  ]);

  return <div className="catalog-edition catalog-edition-hero"><CatalogGrid catalogs={catalogs.map(toPublicCatalog)} categories={categories} warehouses={warehouses} locale={locale} dict={dict} description={locale === "ar" ? settings.libraryDescriptionAr : settings.libraryDescriptionEn} /></div>;
}
