import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import ProductImportForm from "@/components/admin/ProductImportForm";
import type { Locale } from "@/i18n/config";

const example = JSON.stringify([{
  catalogSlug: "catalog-slug",
  modelCode: "MODEL-CODE",
  nameAr: "اسم الموديل",
  nameEn: "Model name",
  images: ["/path/to/the-matching-catalog-image.jpeg"],
  unit: "set",
  piecesPerUnit: 3,
  minimum: 1,
  step: 1,
  priceSar: "",
  colors: [{ color: "أسود", sku: "VARIANT-SKU", barcode: "", stock: { "warehouse-slug": 0 } }],
}], null, 2);

export default async function ProductImportPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const access = await requirePermission(locale, "catalogs.view");
  await requirePermission(locale, "catalogs.create");
  await requirePermission(locale, "catalogs.inventory");
  const ar = locale === "ar";
  return <div className="mx-auto max-w-4xl space-y-5">
    <Link href={`/${locale}/admin/products`} className="text-sm text-(--color-gold) underline underline-offset-4">{ar ? "رجوع للموديلات" : "Back to models"}</Link>
    <h1 className="text-3xl font-semibold">{ar ? "استيراد الموديلات دفعة واحدة" : "Bulk model import"}</h1>
    <p className="text-sm leading-7 text-(--color-bone)">{ar ? "أضف حتى 200 موديل جديد في الدفعة. طابق كل موديل مع كتالوجه وصوره، وحدّد ألوانه برموز الأصناف وأرصدتها الحالية لكل مستودع. الاستيراد لا يستبدل موديلات موجودة، والموديلات تُحفظ مسودات افتراضياً." : "Add up to 200 new models per batch. Match each model to its catalog and images, with variant SKUs and current stock by warehouse. Existing models are not overwritten. Imports default to drafts."}</p>
    <details className="rounded-xl border border-(--color-line) p-4">
      <summary className="cursor-pointer text-sm text-(--color-gold)">{ar ? "مثال على الصيغة المطلوبة (للتوضيح فقط)" : "Example input format (illustrative only)"}</summary>
      <pre dir="ltr" className="mt-4 overflow-auto rounded-lg bg-(--color-ink) p-3 text-xs">{example}</pre>
      <p className="mt-3 text-sm text-(--color-bone)">{ar ? "اترك السعر فارغاً إذا لم يُحدد بعد. وحدات البيع: piece للحقيبة، set للطقم، carton للكرتون. أرصدة المخزون للإدارة فقط؛ العميل يرى التوفر دون الرقم." : "Leave the price blank if unknown. Selling units: piece, set, or carton. Stock counts are private; customers see availability without counts."}</p>
    </details>
    <ProductImportForm locale={locale} canPublish={access.permissions.includes("catalogs.edit")}/>
  </div>;
}
