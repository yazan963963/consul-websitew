"use client";

import { useState } from "react";
import { Check, MapPin, PackageCheck, PackageX } from "lucide-react";
import type { Warehouse } from "@/lib/types";
import type { PublicAvailability } from "@/lib/public-catalog";
import type { Locale } from "@/i18n/config";

export default function InventoryDisplay({ inventory, warehouses, locale, selectedColor, onSelectColor }: {
  inventory: PublicAvailability[]; warehouses: Warehouse[]; locale: Locale;
  selectedColor?: string; onSelectColor?: (color:string)=>void;
}) {
  const [localSelected, setSelected] = useState(0);
  const selected = selectedColor === undefined ? localSelected : inventory.findIndex(item=>item.color===selectedColor);
  const ar = locale === "ar";
  const current = inventory[Math.min(selected, inventory.length - 1)];
  return <section className="mb-6 overflow-hidden rounded-xl border border-(--color-line) bg-(--color-ink)/40">
    <div className="border-b border-(--color-line) p-4">
      <div className="flex flex-col justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs uppercase tracking-[.18em] text-(--color-gold)"><PackageCheck size={15}/>{ar ? "الألوان والتوفر" : "Colors & availability"}</p>
          <p className="mt-2 text-xs text-(--color-smoke)">{current ? (ar ? "اختر اللون لمعرفة توفره في المستودعات" : "Select a color to check warehouse availability") : (ar ? "بيانات التوفر قيد التحديث" : "Availability is being updated")}</p>
        </div>
        <div className="flex max-w-full flex-wrap gap-2 pb-1">
          {inventory.map((item, index) => <button type="button" key={`${item.color}-${index}`} aria-pressed={selected === index} onClick={() => {setSelected(index);onSelectColor?.(item.color);}} className={`relative shrink-0 rounded-lg border px-4 py-2 text-xs transition ${selected === index ? "border-(--color-gold) bg-(--color-gold) text-(--color-ink)" : "border-(--color-line) bg-(--color-surface)/70 text-(--color-bone) hover:border-(--color-gold)/50"}`}>
            {selected === index && <Check size={12} className="me-1 inline"/>}{item.color}
          </button>)}
        </div>
      </div>
    </div>
    <div aria-live="polite" className={warehouses.length > 1 ? "grid gap-3 p-4 sm:grid-cols-2" : "grid gap-3 p-4"}>
      {warehouses.map(warehouse => {
        const available = current?.availableByWarehouse[warehouse.id] === true;
        const statusClass = current ? (available ? "text-emerald-400" : "text-red-400") : "text-(--color-smoke)";
        return <div key={warehouse.id} className="flex items-center justify-between rounded-lg bg-(--color-surface-2)/50 px-4 py-3">
          <div>
            <p className="flex items-center gap-1.5 text-sm text-(--color-ivory)"><MapPin size={14} className="text-(--color-gold)"/>{ar ? warehouse.cityAr : warehouse.cityEn}</p>
            <p className={`mt-3 text-sm font-semibold ${statusClass}`}>{current ? (available ? (ar ? "متوفر" : "Available") : (ar ? "نفدت الكمية" : "Out of stock")) : (ar ? "التوفر قيد التحديث" : "Availability pending")}</p>
          </div>
          {available ? <PackageCheck size={21} className={statusClass}/> : <PackageX size={21} className={statusClass}/>}
        </div>;
      })}
    </div>
  </section>;
}
