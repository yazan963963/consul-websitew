import "server-only";
import { revalidatePath } from "next/cache";
import { daftraStock, daftraStocks } from "./daftra";
import { isDaftraSalesStore } from "./daftra-warehouse-scope";
import { getProducts } from "./products";
import { getSupabaseClient } from "./supabase/client";

export function revalidateDaftraCatalogs() {
  revalidatePath("/[locale]/catalog/[slug]", "page");
  revalidatePath("/[locale]/cart", "page");
  revalidatePath("/[locale]/checkout", "page");
  revalidatePath("/[locale]/catalogs", "page");
  revalidatePath("/[locale]/warehouses", "page");
  revalidatePath("/[locale]/warehouses/[slug]", "page");
}

export async function refreshDaftraInventory() {
  const db = getSupabaseClient();
  if (!db) throw new Error("database");
  const products = (await getProducts()).filter(p => p.status === "published" && p.inventory.some(v => v.daftra));
  const storeIds = [...new Set(products.flatMap(p => p.inventory.flatMap(v => v.daftra ? (v.daftra.locations ?? [v.daftra]).map(location => location.storeId) : [])))].filter(isDaftraSalesStore);
  const reports = new Map<string, Awaited<ReturnType<typeof daftraStock>>>();
  let unavailableStores = 0;
  for (let i = 0; i < storeIds.length; i += 12) {
    const ids = storeIds.slice(i, i + 12);
    try {
      for (const [id, report] of await daftraStocks(ids)) {
        if (report.available) reports.set(id, report);
        else unavailableStores++;
      }
      continue;
    } catch { /* Retry individually to isolate an unavailable warehouse. */ }
    for (let j = 0; j < ids.length; j += 4) await Promise.all(ids.slice(j, j + 4).map(async id => {
      try {
        const report = await daftraStock(id);
        if (!report.available) throw new Error("on_hand_only");
        reports.set(id, report);
      } catch {
        unavailableStores++;
      }
    }));
  }
  const syncedAt = new Date().toISOString();
  let updated = 0, conflicts = 0, errors = 0, unverified = 0;
  for (let i = 0; i < products.length; i += 24) {
    await Promise.all(products.slice(i, i + 24).map(async product => {
      let changed = false;
      const inventory = product.inventory.map(variant => {
        const source = variant.daftra;
        if (!source) return variant;
        const quantities: Record<string, number> = {};
        const locations = (source.locations ?? [source]).filter(location => isDaftraSalesStore(location.storeId)).map(location => {
          const { warehouseId } = location;
          const report = reports.get(location.storeId);
          let quantity = 0;
          if (!report) {
            const age = Date.now() - Date.parse(location.syncedAt);
            const previous = 'quantity' in location ? location.quantity : variant.quantities[warehouseId];
            quantity = age >= 0 && age <= 48 * 60 * 60 * 1000 && typeof previous === "number" && Number.isSafeInteger(previous) ? Math.max(0, previous) : 0;
          } else {
            const balance = report.balances.get(source.itemId);
            const valid = balance?.quantity != null && Number.isSafeInteger(balance.quantity) && balance.unit === source.unit;
            if (!valid) unverified++;
            quantity = valid ? Math.max(0, balance.quantity!) : 0;
            changed = true;
          }
          quantities[warehouseId] = (quantities[warehouseId] ?? 0) + quantity;
          return { storeId: location.storeId, warehouseId, syncedAt: report ? syncedAt : location.syncedAt, quantity };
        });
        if (Object.keys(variant.quantities).length !== Object.keys(quantities).length || Object.entries(quantities).some(([id, qty]) => variant.quantities[id] !== qty)) changed = true;
        return { ...variant, quantities, daftra: { ...source, syncedAt: locations[0]?.syncedAt ?? source.syncedAt, ...(source.locations || !locations.length ? { locations } : {}) } };
      });
      if (!changed) return;
      if (!product.updated_at) { conflicts++; return; }
      const { data, error } = await db.from("products").update({ inventory, updated_at: syncedAt })
        .eq("id", product.id).eq("updated_at", product.updated_at).eq("status", "published").select("id").maybeSingle();
      if (error) errors++;
      else if (data) updated++;
      else conflicts++;
    }));
  }
  if (updated) revalidateDaftraCatalogs();
  return { tracked: products.length, updated, conflicts, errors, unavailableStores, unverified };
}
