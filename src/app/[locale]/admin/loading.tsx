export default function AdminLoading(){
  return <div role="status" aria-live="polite" className="mx-auto max-w-7xl space-y-6"><span className="text-sm text-(--color-smoke)">جارٍ التحميل… / Loading…</span><div className="h-36 rounded-2xl bg-(--color-surface)"/><div className="grid gap-4 sm:grid-cols-4">{[0,1,2,3].map(i=><div key={i} className="h-28 rounded-2xl border border-(--color-line) bg-(--color-surface)"/>)}</div></div>;
}
