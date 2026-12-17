import "server-only";
import { daftraStores } from "./daftra";
import { getSupabaseClient } from "./supabase/client";

// Confirmed by the store owner: Daftra's Abha (South) serves Khamis Mushait.
const salesStores = { "34": "makkah", "4": "jeddah", "3": "jeddah", "5": "madinah", "42": "khames-mshet" } as const;
export function isDaftraSalesStore(id: string) {
  return Object.prototype.hasOwnProperty.call(salesStores, id);
}

export async function getDaftraSalesStores() {
  const db = getSupabaseClient();
  if (!db) throw new Error("sales_mapping");
  const [sources, sites] = await Promise.all([
    daftraStores(), db.from("warehouses").select("id,slug").in("slug", [...new Set(Object.values(salesStores))]).eq("active", true),
  ]);
  if (sites.error) throw new Error("sales_mapping");
  const mapping = sources.filter(s => isDaftraSalesStore(s.id)).flatMap(store => {
    const slug = salesStores[store.id as keyof typeof salesStores];
    const site = sites.data?.find(row => row.slug === slug);
    return site ? [{ ...store, warehouseId: String(site.id) }] : [];
  });
  if (mapping.length !== Object.keys(salesStores).length) throw new Error("sales_mapping");
  return mapping;
}
