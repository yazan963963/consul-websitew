import Link from "next/link";
import DaftraSyncForm from "@/components/admin/DaftraSyncForm";
import DaftraBulkImport from "@/components/admin/DaftraBulkImport";
import type { Locale } from "@/i18n/config";
import { requirePermission } from "@/lib/auth";
import { getCatalogs, getWarehouses } from "@/lib/data";
import { publishDaftraPage } from "@/lib/daftra-import";
import { daftraConfigured, daftraError, daftraProducts, daftraStock } from "@/lib/daftra";
import { getDaftraSalesStores } from "@/lib/daftra-warehouse-scope";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export default async function IntegrationsPage({ params, searchParams }: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<{ page?: string; q?: string; store?: string; read?: string; import?: string; saved?: string; skipped?: string }>;
}) {
  const { locale } = await params;
  const access = await requirePermission(locale, "settings.view");
  const query = await searchParams;
  const ar = locale === "ar";
  const canRead = access.permissions.includes("catalogs.inventory");
  const canApply = canRead && access.permissions.includes("settings.manage");
  const configured = daftraConfigured();
  const shouldRead = configured && canRead && query.read === "1";
  const q = typeof query.q === "string" ? query.q.trim().slice(0, 120) : "";
  const page = typeof query.page === "string" && /^[1-9][0-9]{0,3}$/.test(query.page) ? Number(query.page) : 1;
  const storeId = typeof query.store === "string" && /^[1-9][0-9]{0,15}$/.test(query.store) ? query.store : "";
  const base = `/${locale}/admin/integrations`;
  const url = (n: number) => base + "?" + new URLSearchParams({ read: "1", q, page: String(n), store: storeId });
  const [products, stores, warehouses] = shouldRead ? await Promise.all([
    daftraProducts(page, 25, q).then(value => ({ value, error: "" }), err => ({ value: null, error: daftraError(err, ar) })),
    getDaftraSalesStores().then(value => ({ value, error: "" }), err => ({ value: [], error: daftraError(err, ar) })),
    getWarehouses(),
  ]) : [null, null, []] as const;
  const selected = stores?.value.find(s => s.id === storeId);
  const stock = selected ? await daftraStock(selected.id).then(value => ({ value, error: "" }), err => ({ value: null, error: daftraError(err, ar) })) : null;
  const errors = [...new Set([products?.error, stores?.error, stock?.error].filter(Boolean))];
  const canPublish = canApply && access.permissions.includes("catalogs.create") && access.permissions.includes("catalogs.edit");
  const canBulkImport = canPublish && access.permissions.includes("warehouses.manage") && access.permissions.includes("categories.manage");
  const report = stock?.value;
  const eligible = report?.available && canPublish ? (products?.value?.items ?? []).flatMap(item => {
    const balance = report.balances.get(item.id);
    return item.image && balance && Number.isSafeInteger(balance.quantity) && Number(balance.quantity) > 0
      ? [{ ...item, unit: balance.unit }] : [];
  }) : [];
  const catalogs = shouldRead && canApply ? (await getCatalogs()).filter(c => !c.id.startsWith("imported-")) : [];

  return <div className="mx-auto max-w-6xl space-y-6">
    <header>
      <p className="text-xs text-(--color-gold)">CONSUL / DAFTRA</p>
      <h1 className="mt-3 text-3xl font-semibold">{ar ? "ربط الأصناف والمخزون مع دفترة" : "Daftra products and inventory"}</h1>
      <p className="mt-3 text-sm leading-7 text-(--color-bone)">{ar ? "القراءة من دفترة باتجاه واحد. الأرصدة تظهر هنا للإدارة فقط؛ العميل يرى حالة التوفر دون الأرقام." : "One-way reads from Daftra. This admin view contains balances; customers see availability only."}</p>
      <p className="mt-1 text-xs text-(--color-bone)">{ar ? "الأصناف المنشورة من دفترة تتحدّث مرة يومياً. عند نفادها تُخفى من المتجر، وتعود بعد توفرها في المزامنة التالية." : "Published Daftra items refresh daily. Sold-out items disappear from the storefront and return after a later in-stock sync."}</p>
    </header>
    {configured && canBulkImport && <DaftraBulkImport locale={locale}/>}
    {!canRead ? <p>{ar ? "عرض الأصناف والأرصدة يتطلب صلاحية المخزون." : "Inventory permission is required to read products and balances."}</p>
      : !configured ? <p>{ar ? "المفتاح غير متاح في هذا النشر. راجع إعدادات Production في Vercel." : "The key is not available in this deployment. Check the Production settings on Vercel."}</p>
      : !shouldRead ? <Link href={url(1)} prefetch={false} className="inline-block rounded-lg bg-(--color-gold) px-5 py-3 text-sm font-semibold text-(--color-ink)">{ar ? "جلب الأصناف من دفترة" : "Read products from Daftra"}</Link>
      : <>
        <form method="get" action={base} className="flex flex-wrap items-end gap-3 rounded-xl border border-(--color-line) p-4">
          <input type="hidden" name="read" value="1"/>
          <label className="text-sm">{ar ? "بحث عن صنف" : "Search products"}<input className="mt-2 block rounded-lg border border-(--color-line) bg-(--color-ink) p-2.5" name="q" defaultValue={q} maxLength={120}/></label>
          <label className="text-sm">{ar ? "عرض رصيد مستودع" : "Show warehouse balance"}<select className="mt-2 block rounded-lg border border-(--color-line) bg-(--color-ink) p-2.5" name="store" defaultValue={selected?.id ?? ""}>
            <option value="">{ar ? "بدون أرصدة" : "Without balances"}</option>
            {stores?.value.map(store => <option key={store.id} value={store.id}>{store.name}</option>)}
          </select></label>
          <button className="rounded-lg bg-(--color-gold) px-4 py-2.5 text-sm font-semibold text-(--color-ink)">{ar ? "جلب البيانات" : "Read data"}</button>
        </form>
        {errors.map(error => <p key={error} role="alert" className="text-sm text-red-400">{error}</p>)}
        {query.import === "done" && <p role="status" className="text-sm">{ar ? `تم نشر ${Number(query.saved) || 0} صنف، وتخطّي ${Number(query.skipped) || 0}.` : `Published ${Number(query.saved) || 0}; skipped ${Number(query.skipped) || 0}.`}</p>}
        {(query.import === "failed" || query.import === "invalid") && <p role="alert" className="text-sm text-red-400">{ar ? "تعذّر النشر. راجع القسم والمستودعين والوحدة والأصناف المختارة." : "Unable to publish. Check the category, warehouses, selling unit and selected items."}</p>}
        {selected && eligible.length > 0 && <form action={publishDaftraPage.bind(null, locale)} className="space-y-4 rounded-xl border border-(--color-line) bg-(--color-surface) p-4">
          <h2 className="text-xl font-semibold">{ar ? "نشر الأصناف المصوّرة والمتوفرة" : "Publish pictured, in-stock items"}</h2>
          <p className="text-sm leading-6">{ar ? "اختر أصنافاً من القسم نفسه وبوحدة البيع نفسها. كل صنف يُنشر حسب اسمه في دفترة، بدون دمج ألوان أو تغيير أسعار." : "Choose items from one section and selling unit. Each item uses its Daftra name, without merging colors or changing prices."}</p>
          <input type="hidden" name="store" value={selected.id}/><input type="hidden" name="page" value={page}/><input type="hidden" name="q" value={q}/>
          <fieldset className="grid max-h-60 gap-2 overflow-auto p-1 sm:grid-cols-2">
            <legend className="text-sm">{ar ? "الأصناف في هذه الصفحة" : "Items on the current page"}</legend>
            {eligible.map(item => <label key={item.id} className="flex items-start gap-2 rounded-lg border border-(--color-line) p-2 text-xs"><input type="checkbox" name="items" value={item.id}/><span>{item.name} · {item.sku || item.id} · {item.unit || (ar ? "بدون تسمية وحدة" : "No unit label")}</span></label>)}
          </fieldset>
          <div className="grid gap-3 sm:grid-cols-2">
            <label>{ar ? "كتالوج الموقع" : "Website catalog"}<select name="catalog" required defaultValue="" className="mt-1 block w-full rounded-lg bg-(--color-ink) p-2"><option value="" disabled>—</option>{catalogs.map(c => <option key={c.id} value={c.id}>{ar ? c.nameAr : c.nameEn}</option>)}</select></label>
            <label>{ar ? "مستودع الموقع المقابل" : "Matching website warehouse"}<select name="warehouse" required defaultValue="" className="mt-1 block w-full rounded-lg bg-(--color-ink) p-2"><option value="" disabled>—</option>{warehouses.map(w => <option key={w.id} value={w.id}>{ar ? w.nameAr : w.nameEn}</option>)}</select></label>
            <label>{ar ? "وحدة دفترة كما ظهرت" : "Daftra unit as displayed"}<input name="daftraUnit" maxLength={100} placeholder={ar ? "اتركها فارغة إذا لم تظهر" : "Leave blank if not shown"} className="mt-1 block w-full rounded-lg bg-(--color-ink) p-2"/></label>
            <label>{ar ? "وحدة البيع بالموقع" : "Website selling unit"}<select name="unit" required defaultValue="" className="mt-1 block w-full rounded-lg bg-(--color-ink) p-2"><option value="" disabled>—</option><option value="piece">{ar ? "قطعة" : "Piece"}</option><option value="set">{ar ? "طقم" : "Set"}</option><option value="carton">{ar ? "كرتون" : "Carton"}</option></select></label>
            <label>{ar ? "عدد القطع في الوحدة" : "Pieces per selling unit"}<input name="pieces" type="number" min={1} max={1000} required className="mt-1 block w-full rounded-lg bg-(--color-ink) p-2"/></label>
          </div>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="confirmed" required/>{ar ? "أؤكد القسم والمستودع ووحدة البيع للأصناف المختارة." : "I confirm the section, warehouse and selling unit for the selected items."}</label>
          <button className="rounded-lg bg-(--color-gold) px-4 py-2.5 text-sm font-semibold text-(--color-ink)">{ar ? "نشر الأصناف المختارة" : "Publish selected items"}</button>
        </form>}
        {products?.value && <section className="space-y-3">
          <h2 className="text-xl font-semibold">{ar ? "أصناف دفترة" : "Daftra products"}{products.value.total != null && ` · ${products.value.total}`}</h2>
          {stock?.value && <p className="text-xs text-(--color-bone)">{stock.value.available
            ? (ar ? "المعروض هو الرصيد المتاح حسب تقرير دفترة." : "Balances reflect available stock in Daftra.")
            : (ar ? "المعروض رصيد فعلي فقط؛ لا يُستخدم لتفعيل الطلب." : "On-hand stock only; not used to enable orders.")}</p>}
          <div className="overflow-x-auto rounded-xl border border-(--color-line)">
            <table className="w-full text-start text-sm">
              <thead className="border-b border-(--color-line) bg-(--color-surface)"><tr>{(ar ? ["الصنف", "رمز الصنف", "الباركود", ...(selected ? ["الرصيد", "الوحدة"] : [])] : ["Product", "SKU", "Barcode", ...(selected ? ["Balance", "Unit"] : [])]).map(label => <th key={label} scope="col" className="p-3 text-start">{label}</th>)}</tr></thead>
              <tbody>{products.value.items.map(item => {
                const balance = stock?.value?.balances.get(item.id);
                return <tr key={item.id} className="border-b border-(--color-line) last:border-0">
                  <td className="p-3">{item.name || "—"}</td><td className="p-3" dir="ltr">{item.sku || "—"}</td><td className="p-3" dir="ltr">{item.barcode || "—"}</td>
                  {selected && <><td className="p-3">{balance?.quantity ?? "—"}</td><td className="p-3">{balance?.unit || "—"}</td></>}
                </tr>;
              })}</tbody>
            </table>
          </div>
          {!products.value.items.length && <p className="text-sm text-(--color-bone)">{ar ? "لا توجد أصناف في هذه الصفحة." : "No products on this page."}</p>}
          <nav className="flex items-center gap-4 text-sm" aria-label={ar ? "صفحات أصناف دفترة" : "Daftra product pages"}>
            {page > 1 && <Link className="text-(--color-gold)" href={url(page - 1)} prefetch={false}>{ar ? "السابق" : "Previous"}</Link>}
            <span>{ar ? "صفحة" : "Page"} {page}</span>
            {products.value.next && page < 9999 && <Link className="text-(--color-gold)" href={url(page + 1)} prefetch={false}>{ar ? "التالي" : "Next"}</Link>}
          </nav>
        </section>}
        {canApply && Boolean(stores?.value.length) && warehouses.length > 0 && <section className="space-y-3">
          <h2 className="text-xl font-semibold">{ar ? "تحديث أرصدة الموديلات الموجودة" : "Update stock for existing models"}</h2>
          <p className="text-sm leading-7 text-(--color-bone)">{ar ? "حدّد المستودعين وعاين المطابقة. التطبيق يحفظ الرصيد ويربط الألوان المطابقة برمز الصنف أو الباركود لتحديثها تلقائياً لاحقاً. لا يغيّر الأسعار أو الصور أو التصنيفات." : "Choose both warehouses and preview matches. Applying saves balances and links uniquely matched variants by SKU or barcode for future automatic updates. Prices, images and categories are unchanged."}</p>
          <DaftraSyncForm locale={locale} stores={stores?.value ?? []} warehouses={warehouses.map(w => ({ id: w.id, name: ar ? w.nameAr : w.nameEn }))} catalogs={catalogs.map(c => ({ id: c.id, name: ar ? c.nameAr : c.nameEn, warehouseIds: c.warehouseIds }))} initialStore={selected?.id ?? ""}/>
        </section>}
      </>}
  </div>;
}
