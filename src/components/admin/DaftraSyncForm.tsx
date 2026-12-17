"use client";

import { useActionState, useState } from "react";
import { syncDaftraStock, type DaftraSyncState } from "@/lib/daftra-actions";
import type { Locale } from "@/i18n/config";

export default function DaftraSyncForm({ locale, stores, warehouses, catalogs, initialStore }: {
  locale: Locale;
  stores: { id: string; name: string }[];
  warehouses: { id: string; name: string }[];
  catalogs: { id: string; name: string; warehouseIds: string[] }[];
  initialStore: string;
}) {
  const ar = locale === "ar";
  const [state, action, pending] = useActionState<DaftraSyncState, FormData>(syncDaftraStock.bind(null, locale), {});
  const [store, setStore] = useState(initialStore);
  const [warehouse, setWarehouse] = useState("");
  const [catalog, setCatalog] = useState("");
  const input = "mt-2 w-full rounded-lg border border-(--color-line) bg-(--color-ink) p-2.5";
  return <form action={action} className="space-y-4 rounded-xl border border-(--color-line) p-4">
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm">{ar ? "مستودع دفترة" : "Daftra warehouse"}<select name="store" className={input} value={store} onChange={event => setStore(event.target.value)} required>
        <option value="">{ar ? "اختر مستودع المصدر" : "Select source warehouse"}</option>
        {stores.map(store => <option key={store.id} value={store.id}>{store.name}</option>)}
      </select></label>
      <label className="text-sm">{ar ? "مستودع الموقع المقابل" : "Matching website warehouse"}<select name="warehouse" className={input} value={warehouse} onChange={event => { setWarehouse(event.target.value); setCatalog(""); }} required>
        <option value="">{ar ? "اختر المستودع المقابل" : "Select target warehouse"}</option>
        {warehouses.map(store => <option key={store.id} value={store.id}>{store.name}</option>)}
      </select></label>
      <label className="text-sm">{ar ? "الكتالوج (اختياري)" : "Catalog (optional)"}<select name="catalog" className={input} value={catalog} onChange={event => setCatalog(event.target.value)}>
        <option value="">{ar ? "كل كتالوجات المستودع" : "All catalogs in this warehouse"}</option>
        {catalogs.filter(entry => entry.warehouseIds.includes(warehouse)).map(entry => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
      </select></label>
    </div>
    <label className="flex items-start gap-2 text-xs leading-6"><input className="mt-1.5" type="checkbox" name="confirmUnits"/>{ar ? "أؤكّد أن المستودع نفسه وأن وحدات الرصيد في دفترة توافق وحدات البيع في الموقع. التأكيد لازم للتطبيق فقط." : "I confirm the warehouse and selling units match. Required only when applying stock."}</label>
    <div className="flex flex-wrap gap-2">
      <button name="mode" value="preview" type="submit" disabled={pending} className="rounded-lg border border-(--color-line) px-4 py-2 text-sm disabled:opacity-50">{ar ? "معاينة المطابقة" : "Preview matches"}</button>
      <button name="mode" value="apply" type="submit" disabled={pending} className="rounded-lg bg-(--color-gold) px-4 py-2 text-sm font-semibold text-(--color-ink) disabled:opacity-50">{ar ? "تحديث الأرصدة المطابقة" : "Apply matched stock"}</button>
    </div>
    {pending && <p role="status" className="text-sm">{ar ? "جارٍ جلب البيانات…" : "Reading Daftra…"}</p>}
    {state.error && <p role="alert" className="text-sm text-red-400">{state.error}</p>}
    {state.report && <div role="status" className="text-sm leading-7 text-(--color-bone)">
      {ar ? `ألوان فُحصت: ${state.report.read} · مطابقة: ${state.report.matched} · بلا مطابقة: ${state.report.unmatched} · مطابقة ملتبسة: ${state.report.ambiguous} · رصيد أو وحدة غير مؤكدة: ${state.report.unverified}` : `Variants checked: ${state.report.read} · matched: ${state.report.matched} · unmatched: ${state.report.unmatched} · ambiguous: ${state.report.ambiguous} · unverified balance or unit: ${state.report.unverified}`}
      {!state.report.applied && state.report.read > 0 && !state.report.available && <p>{ar ? "هذه معاينة للرصيد الفعلي فقط. التطبيق يتطلب الرصيد المتاح للبيع." : "This preview uses on-hand stock only. Applying requires available stock."}</p>}
      {state.report.applied && <p>{ar ? `موديلات حُدّثت: ${state.report.updated} · تعديلات متزامنة لم تُستبدل: ${state.report.conflicts}` : `Models updated: ${state.report.updated} · concurrent changes skipped: ${state.report.conflicts}`}</p>}
    </div>}
  </form>;
}
