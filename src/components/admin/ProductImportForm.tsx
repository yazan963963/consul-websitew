"use client";

import { useActionState, useState } from "react";
import { importProducts } from "@/lib/product-import-actions";
import type { Locale } from "@/i18n/config";

export default function ProductImportForm({ locale, canPublish }: { locale: Locale; canPublish: boolean }) {
  const ar = locale === "ar";
  const [state, action, pending] = useActionState(importProducts.bind(null, locale), {});
  const [models, setModels] = useState("");
  return <form action={action} className="space-y-4 rounded-2xl border border-(--color-line) bg-(--color-surface) p-5">
    <label className="block text-sm" htmlFor="model-import-json">{ar ? "بيانات الموديلات (JSON)" : "Model data (JSON)"}</label>
    <textarea id="model-import-json" name="models" required rows={13} maxLength={250_000} value={models} onChange={event => setModels(event.target.value)} dir="ltr" spellCheck={false} className="w-full rounded-xl border border-(--color-line) bg-(--color-ink) p-4 font-mono text-sm"/>
    {canPublish && <label className="flex items-start gap-3 text-sm leading-6">
      <input type="checkbox" name="publish" className="mt-1 accent-(--color-gold)"/>
      <span>{ar ? "انشر الموديلات فوراً. أؤكّد أن الصور والألوان والأرصدة الحالية صحيحة." : "Publish immediately. I confirm the photos, colors, and current stock are correct."}</span>
    </label>}
    <button type="submit" disabled={pending} className="rounded-xl bg-(--color-gold) px-5 py-3 text-sm font-semibold text-(--color-ink) disabled:opacity-50">
      {pending ? (ar ? "جارٍ حفظ الدفعة…" : "Saving batch…") : (ar ? "استيراد الموديلات" : "Import models")}
    </button>
    {state.error && <p role="alert" className="text-sm text-red-400">{state.error}</p>}
    {state.saved != null && <p role="status" className="text-sm text-emerald-400">{ar ? `تم حفظ ${state.saved} موديل ${state.published ? "ونشرها" : "كمسودات"}.` : `Saved ${state.saved} models${state.published ? " and published them" : " as drafts"}.`}</p>}
  </form>;
}
