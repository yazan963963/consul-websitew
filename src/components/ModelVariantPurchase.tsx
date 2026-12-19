'use client';

import { useId, useState } from 'react';
import { formatMoney } from '@/lib/money';
import { mergeCartLines, readCart, validQuantity, writeCart, type CartLine } from '@/lib/cart';
import type { Locale } from '@/i18n/config';

export interface ModelChoice {
  productId: string; color: string; label: string; minimum: number; step: number; price: number | null; unitLabel: string;
}

export default function ModelVariantPurchase({ choices, locale }: { choices: ModelChoice[]; locale: Locale }) {
  const ar = locale === 'ar';
  const id = useId();
  const [entered, setEntered] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const lines: CartLine[] = [];
  let invalid = false;
  for (const choice of choices) {
    const qty = Number(entered[choice.productId] || 0);
    if (!qty) continue;
    if (!validQuantity(qty, choice.minimum, choice.step)) invalid = true;
    else lines.push({ productId: choice.productId, color: choice.color, quantity: qty });
  }
  function update(choice: ModelChoice, value: string) {
    setEntered(previous => ({ ...previous, [choice.productId]: value }));
    setMessage('');
  }
  return <section className="mt-4 space-y-3" aria-labelledby={id}>
    <h4 id={id} className="text-sm font-medium">{ar ? 'اختَر اللون أو المقاس وحدّد الكمية' : 'Choose a color or size and quantity'}</h4>
    <div className="grid gap-2 sm:grid-cols-2">{choices.map((choice, index) => {
      const value = entered[choice.productId] ?? '0', quantity = Number(value);
      const fieldId = `${id}-${index}`;
      return <div key={choice.productId} className="space-y-2 rounded-xl border border-(--color-line) p-3">
        <label htmlFor={fieldId} className="block text-sm">{choice.label}</label>
        <p className="text-xs text-(--color-bone)">{choice.unitLabel} · {choice.price == null ? (ar ? 'السعر بانتظار التسعير' : 'Price awaiting confirmation') : formatMoney(choice.price, locale)}</p>
        <div className="flex items-center gap-2" dir="ltr">
          <button type="button" className="rounded border border-(--color-line) px-3 py-2" disabled={!quantity} aria-label={`${ar ? 'تقليل كمية' : 'Decrease'} ${choice.label}`} onClick={() => update(choice, String(quantity <= choice.minimum ? 0 : quantity - choice.step))}>−</button>
          <input id={fieldId} type="number" min={0} max={1000000} value={value} onChange={event => update(choice, event.target.value)} aria-invalid={quantity !== 0 && !validQuantity(quantity, choice.minimum, choice.step)} className="w-20 rounded border border-(--color-line) bg-transparent p-2 text-center" />
          <button type="button" className="rounded border border-(--color-line) px-3 py-2" disabled={quantity >= 1000000 || quantity + choice.step > 1000000} aria-label={`${ar ? 'زيادة كمية' : 'Increase'} ${choice.label}`} onClick={() => update(choice, String(quantity < choice.minimum ? choice.minimum : quantity + choice.step))}>+</button>
        </div>
      </div>;
    })}</div>
    <button type="button" disabled={invalid || !lines.length} className="rounded-xl bg-(--color-gold) px-5 py-3 text-sm font-semibold text-(--color-ink) disabled:opacity-40" onClick={() => {
      try { writeCart(mergeCartLines(readCart(), lines)); setMessage(ar ? 'تمت إضافة الخيارات إلى السلة' : 'Selections added to your cart'); }
      catch { setMessage(ar ? 'تعذّر حفظ السلة. راجع عدد البنود أو إعدادات المتصفح.' : 'Unable to save the cart. Check cart capacity or browser settings.'); }
    }}>{ar ? 'إضافة الخيارات المختارة للسلة' : 'Add selections to cart'}</button>
    {invalid && <p role="alert" className="text-sm">{ar ? 'راجع الحد الأدنى والزيادة للكميات المختارة.' : 'Check the minimum and increment for your selections.'}</p>}
    {message && <p role="status" className="text-sm">{message}</p>}
  </section>;
}
