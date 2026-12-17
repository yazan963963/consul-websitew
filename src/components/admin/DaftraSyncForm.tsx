"use client";

import { useActionState } from "react";
import { syncDaftraStock, type DaftraSyncState } from "@/lib/daftra-actions";
import type { Locale } from "@/i18n/config";

export default function DaftraSyncForm({ locale, stores, warehouses, initialStore }: {
  locale: Locale;
  stores: { id: string; name: string }[];
  warehouses: { id: string; name: string }[];
  initialStore: string;
}) {
  const ar = locale === "ar";
  const [state, action, pending] = useActionState<DaftraSyncState, FormData>(syncDaftraStock.bind(null, locale), {});
  const input = "mt-2 w-full rounded-lg border border-(--color-line) bg-(--color-ink) p-2.5";
  return <form action={action} className="space-y-4 rounded-xl border border-(--color-line) p-4">
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm">{ar ? "مستودع دفترة" : "Daftra warehouse"}<select name="store" className={input} defaultValue={initialStore} required>
        <option value="">{ar ? "اختر مستودع المصدر" : "Select source warehouse"}</option>
        {stores.map(store => <option key={store.id} value={store.id}>{store.name}</option>)}
      </select></label>
      <label className="text-sm">{ar ? "مستودع الموقع المقابل" : "Matching website warehouse"}<select name="warehouse" className={input} defaultValue="" required>
        <option value="">{ar ? "اختر المستودع المقابل" : "Select target warehouse"}</option>
        {warehouses.map(store => <option key={store.id} value={store.id}>{store.name}</option>)}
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
      {ar ? `أصناف مقروءة: ${state.report.read} · ألوان مطابقة: ${state.report.matched} · غير مطابقة أو غير مؤكدة: ${state.report.skipped}` : `Items read: ${state.report.read} · matched variants: ${state.report.matched} · skipped: ${state.report.skipped}`}
      {state.report.applied && <p>{ar ? `موديلات حُدّثت: ${state.report.updated} · تعديلات متزامنة لم تُستبدل: ${state.report.conflicts}` : `Models updated: ${state.report.updated} · concurrent changes skipped: ${state.report.conflicts}`}</p>}
    </div>}
  </form>;
}
