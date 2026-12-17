import Link from "next/link";
import DaftraSyncForm from "@/components/admin/DaftraSyncForm";
import type { Locale } from "@/i18n/config";
import { requirePermission } from "@/lib/auth";
import { getWarehouses } from "@/lib/data";
import { daftraConfigured, daftraError, daftraProducts, daftraStock, daftraStores } from "@/lib/daftra";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export default async function IntegrationsPage({ params, searchParams }: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<{ page?: string; q?: string; store?: string; read?: string }>;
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
    daftraStores().then(value => ({ value, error: "" }), err => ({ value: [], error: daftraError(err, ar) })),
    getWarehouses(),
  ]) : [null, null, []] as const;
  const selected = stores?.value.find(s => s.id === storeId);
  const stock = selected ? await daftraStock(selected.id).then(value => ({ value, error: "" }), err => ({ value: null, error: daftraError(err, ar) })) : null;
  const errors = [...new Set([products?.error, stores?.error, stock?.error].filter(Boolean))];

  return <div className="mx-auto max-w-6xl space-y-6">
    <header>
      <p className="text-xs text-(--color-gold)">CONSUL / DAFTRA</p>
      <h1 className="mt-3 text-3xl font-semibold">{ar ? "ربط الأصناف والمخزون مع دفترة" : "Daftra products and inventory"}</h1>
      <p className="mt-3 text-sm leading-7 text-(--color-bone)">{ar ? "القراءة من دفترة باتجاه واحد. الأرصدة تظهر هنا للإدارة فقط؛ العميل يرى حالة التوفر دون الأرقام." : "One-way reads from Daftra. This admin view contains balances; customers see availability only."}</p>
    </header>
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
          <p className="text-sm leading-7 text-(--color-bone)">{ar ? "حدّد المستودعين وعاين المطابقة. التحديث يغيّر الرصيد فقط للألوان المطابقة بشكل فريد برمز الصنف أو الباركود. لا ينشئ موديلات ولا يغيّر الأسعار أو الصور أو التصنيفات." : "Choose both warehouses and preview matches. Only uniquely matched variants by SKU or barcode are updated. No models are created, and prices, images and categories are unchanged."}</p>
          <DaftraSyncForm locale={locale} stores={stores?.value ?? []} warehouses={warehouses.map(w => ({ id: w.id, name: ar ? w.nameAr : w.nameEn }))} initialStore={selected?.id ?? ""}/>
        </section>}
      </>}
  </div>;
}
