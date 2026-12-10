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
  return <section className="mb-8 overflow-hidden rounded-[1.75rem] border border-(--color-gold)/20 bg-[linear-gradient(135deg,rgba(198,154,62,.08),transparent_55%)] shadow-[0_24px_80px_rgba(0,0,0,.16)]">
    <div className="border-b border-(--color-line) p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="flex items-center gap-2 text-xs uppercase tracking-[.18em] text-(--color-gold)"><PackageCheck size={15}/>{ar ? "الألوان والتوفر" : "Colors & availability"}</p>
          <p className="mt-2 text-xs text-(--color-smoke)">{current ? (ar ? "اختر اللون لمعرفة توفره في المستودعات" : "Select a color to check warehouse availability") : (ar ? "بيانات التوفر قيد التحديث" : "Availability is being updated")}</p>
        </div>
        <div className="flex max-w-full gap-2 overflow-x-auto pb-1">
          {inventory.map((item, index) => <button type="button" key={`${item.color}-${index}`} aria-pressed={selected === index} onClick={() => {setSelected(index);onSelectColor?.(item.color);}} className={`relative shrink-0 rounded-full border px-4 py-2 text-xs transition ${selected === index ? "border-(--color-gold) bg-(--color-gold) text-(--color-ink)" : "border-(--color-line) bg-(--color-surface)/70 text-(--color-bone) hover:border-(--color-gold)/50"}`}>
            {selected === index && <Check size={12} className="me-1 inline"/>}{item.color}
          </button>)}
        </div>
      </div>
    </div>
    <div aria-live="polite" className="grid gap-3 p-5 sm:grid-cols-3 sm:p-6">
      {warehouses.map(warehouse => {
        const available = current?.availableByWarehouse[warehouse.id] === true;
        const statusClass = current ? (available ? "text-emerald-400" : "text-red-400") : "text-(--color-smoke)";
        return <div key={warehouse.id} className="flex items-center justify-between rounded-2xl border border-(--color-line) bg-(--color-surface)/65 p-4 backdrop-blur-md">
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
