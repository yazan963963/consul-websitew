"use client";

import { useRef, useState } from "react";
import { importDaftraBatch } from "@/lib/daftra-bulk";
import type { Locale } from "@/i18n/config";

const empty = { scanned: 0, imported: 0, linked: 0, existing: 0, noImage: 0, noStock: 0, conflicts: 0, errors: 0 };

export default function DaftraBulkImport({ locale }: { locale: Locale }) {
  const ar = locale === "ar";
  const [counts, setCounts] = useState(empty);
  const [source, setSource] = useState({ stores: 0, total: null as number | null });
  const [status, setStatus] = useState<"idle" | "running" | "paused" | "done">("idle");
  const [message, setMessage] = useState("");
  const cursor = useRef({ page: 1, offset: 0 });
  const stop = useRef(false);
  const running = useRef(false);

  async function run() {
    if (running.current) return;
    running.current = true;
    stop.current = false;
    setStatus("running");
    setMessage("");
    if (status === "done") { cursor.current = { page: 1, offset: 0 }; setCounts(empty); }
    try {
      while (!stop.current) {
        const result = await importDaftraBatch(locale, cursor.current.page, cursor.current.offset);
        setCounts(previous => ({ scanned: previous.scanned + result.totals.scanned, imported: previous.imported + result.totals.imported,
          linked: previous.linked + result.totals.linked, existing: previous.existing + result.totals.existing, noImage: previous.noImage + result.totals.noImage,
          noStock: previous.noStock + result.totals.noStock, conflicts: previous.conflicts + result.totals.conflicts, errors: previous.errors + result.totals.errors }));
        setSource({ stores: result.storeCount, total: result.sourceTotal });
        if (result.next) cursor.current = result.next;
        if (result.error) { setMessage(result.error); setStatus("paused"); return; }
        if (!result.next) { setStatus("done"); return; }
      }
      setStatus("paused");
    } catch {
      setMessage(ar ? "انقطع الاستيراد. اضغط متابعة لإعادة المحاولة من آخر دفعة." : "Import was interrupted. Resume from the last batch.");
      setStatus("paused");
    } finally { running.current = false; }
  }

  return <section className="space-y-4 rounded-xl border border-(--color-line) bg-(--color-surface) p-4">
    <h2 className="text-xl font-semibold">{ar ? "استيراد مستودعات البيع حسب تصنيفات دفترة" : "Import sales warehouses by Daftra category"}</h2>
    <p className="text-sm">{ar ? "المصادر المعتمدة: الجعرانة بمكة، الخمرة والصناعية بجدة، والمدينة المنورة. خميس مشيط بانتظار تأكيد اسمه في دفترة." : "Confirmed sources: Makkah Al-Jarana, Jeddah Al-Khumrah and Industrial, and Madinah. Khamis Mushait awaits source confirmation."}</p>
    <p className="text-sm leading-6">{ar ? "ينشر الأصناف المصوّرة والمتاحة للبيع فقط، بدون تكرار الصنف بين المستودعات. اترك الصفحة مفتوحة حتى انتهاء الاستيراد." : "Only pictured, available items are published, without duplicates across warehouses. Keep this page open until importing finishes."}</p>
    <div className="flex gap-3">
      <button type="button" onClick={run} disabled={status === "running"} className="rounded-lg bg-(--color-gold) px-4 py-2.5 text-sm font-semibold text-(--color-ink) disabled:opacity-50">{status === "paused" ? (ar ? "متابعة الاستيراد" : "Resume import") : status === "done" ? (ar ? "إعادة فحص دفترة" : "Scan Daftra again") : (ar ? "استيراد ونشر الأصناف" : "Import and publish items")}</button>
      {status === "running" && <button type="button" onClick={() => { stop.current = true; }} className="rounded-lg border border-(--color-line) px-4 py-2.5 text-sm">{ar ? "توقف بعد الدفعة" : "Pause after batch"}</button>}
    </div>
    {status !== "idle" && <div role="status" className="space-y-2 text-sm">
      <p>{status === "running" ? (ar ? "الاستيراد جارٍ…" : "Importing…") : status === "done" ? (ar ? "انتهى فحص صفحات دفترة." : "Finished scanning Daftra pages.") : (ar ? "الاستيراد متوقف مؤقتًا." : "Import paused.")}</p>
      <p>{ar ? `مستودعات: ${source.stores} · تم فحص ${counts.scanned}${source.total != null ? ` من ${source.total}` : ""} · نُشر ${counts.imported} · رُبط ${counts.linked} · موجود سابقًا ${counts.existing}` : `Warehouses: ${source.stores} · scanned ${counts.scanned}${source.total != null ? ` of ${source.total}` : ""} · published ${counts.imported} · linked ${counts.linked} · existing ${counts.existing}`}</p>
      <p>{ar ? `بلا صورة: ${counts.noImage} · بلا رصيد مؤكد: ${counts.noStock} · تعارضات: ${counts.conflicts} · تعذّر حفظها: ${counts.errors}` : `No image: ${counts.noImage} · no confirmed stock: ${counts.noStock} · conflicts: ${counts.conflicts} · failed: ${counts.errors}`}</p>
    </div>}
    {message && <p role="alert" className="text-sm text-red-400">{message}</p>}
  </section>;
}
