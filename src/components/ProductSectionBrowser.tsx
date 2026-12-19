'use client';

import { useId, useMemo, useState, type ReactNode } from 'react';
import { Search, X } from 'lucide-react';
import { searchText } from '@/lib/search-text';

export interface SectionEntry { id: string; search: string; available: boolean; preview: boolean; content: ReactNode }

export default function ProductSectionBrowser({ entries, locale }: { entries: SectionEntry[]; locale: string }) {
  const ar = locale === 'ar';
  const uid = useId();
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState('all');
  const indexed = useMemo(() => entries.map(entry => ({ ...entry, keywords: searchText(entry.search) })), [entries]);
  const words = searchText(query).split(/\s+/).filter(Boolean);
  const visible = new Set(indexed.filter(entry => words.every(word => entry.keywords.includes(word)) &&
    (scope === 'all' || (!entry.preview && (scope === 'models' || entry.available)))).map(entry => entry.id));
  const filtered = query || scope !== 'all';
  const clear = () => { setQuery(''); setScope('all'); };
  const showScopes = entries.some(entry => entry.preview || !entry.available);

  return <section id="models" className="mx-auto mt-5 max-w-3xl space-y-4 scroll-mt-32 sm:mt-8 sm:space-y-6">
    <div className="catalog-edition rounded-xl border border-(--color-line) p-2.5 sm:sticky sm:top-28 sm:z-20 sm:p-3">
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-(--color-gold)">{ar ? 'موديلات القسم' : 'Collection models'}</h2>
        <p className="text-xs text-(--color-bone)" role="status">{ar ? `${visible.size} من ${entries.length}` : `${visible.size} of ${entries.length}`}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <label htmlFor={uid} className="relative min-w-0 flex-1">
          <span className="sr-only">{ar ? 'ابحث باسم أو كود الموديل' : 'Search model name or code'}</span>
          <Search size={16} aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-(--color-smoke)" />
          <input id={uid} type="search" dir="auto" maxLength={160} value={query} onChange={event => setQuery(event.target.value)} placeholder={ar ? 'اسم الموديل أو الكود…' : 'Model name or code…'} className="w-full rounded-lg border border-(--color-line) bg-(--color-surface) py-2.5 pe-3 ps-9 text-base outline-none focus:border-(--color-gold) sm:text-sm" />
        </label>
        {filtered && <button type="button" aria-label={ar ? 'مسح البحث والفلاتر' : 'Clear search and filters'} onClick={clear} className="grid min-h-11 min-w-11 place-items-center rounded-lg border border-(--color-line)"><X size={17} /></button>}
        {showScopes && <select aria-label={ar ? 'فلترة الموديلات' : 'Filter models'} value={scope} onChange={event => setScope(event.target.value)} className="w-full rounded-lg border border-(--color-line) bg-(--color-surface) px-3 text-base sm:w-auto sm:text-sm">
          <option value="all">{ar ? 'كل الصور والموديلات' : 'All photos and models'}</option>
          <option value="models">{ar ? 'الموديلات فقط' : 'Models only'}</option>
          <option value="available">{ar ? 'المتاح فقط' : 'Available only'}</option>
        </select>}
      </div>
    </div>
    {entries.map(entry => <div key={entry.id} className="catalog-model-entry" hidden={!visible.has(entry.id)}>{entry.content}</div>)}
    {!visible.size && <div className="rounded-2xl border border-dashed border-(--color-line) p-8 text-center">
      <p className="text-sm text-(--color-bone)">{ar ? 'ما في موديلات بتطابق هالبحث.' : 'No models match this search.'}</p>
      <button type="button" onClick={clear} className="mt-2 min-h-11 text-sm text-(--color-gold) underline">{ar ? 'عرض كل الموديلات' : 'Show all models'}</button>
    </div>}
  </section>;
}
