import "server-only";
import { revalidatePath } from "next/cache";
import { daftraStock } from "./daftra";
import { getProducts } from "./products";
import { getSupabaseClient } from "./supabase/client";

export function revalidateDaftraCatalogs() {
  revalidatePath("/[locale]/catalog/[slug]", "page");
  revalidatePath("/[locale]/cart", "page");
  revalidatePath("/[locale]/checkout", "page");
}

export async function refreshDaftraInventory() {
  const db = getSupabaseClient();
  if (!db) throw new Error("database");
  const products = (await getProducts()).filter(p => p.status === "published" && p.inventory.some(v => v.daftra));
  const storeIds = [...new Set(products.flatMap(p => p.inventory.flatMap(v => v.daftra ? [v.daftra.storeId] : [])))];
  if (storeIds.length > 45) throw new Error("store_limit");
  const reports = new Map<string, Awaited<ReturnType<typeof daftraStock>>>();
  let unavailableStores = 0;
  for (let i = 0; i < storeIds.length; i += 3) {
    await Promise.all(storeIds.slice(i, i + 3).map(async id => {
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
  for (let i = 0; i < products.length; i += 8) {
    await Promise.all(products.slice(i, i + 8).map(async product => {
      let changed = false;
      const inventory = product.inventory.map(variant => {
        const source = variant.daftra;
        if (!source) return variant;
        const report = reports.get(source.storeId);
        if (!report) return variant; // A failed supplier read is not a zero balance.
        const balance = report.balances.get(source.itemId);
        if (!balance || balance.quantity == null || !Number.isSafeInteger(balance.quantity) || balance.unit !== source.unit) {
          unverified++;
          changed = true;
          // A missing or changed unit must not leave the offer orderable.
          return { ...variant, quantities: { [source.warehouseId]: 0 }, daftra: { ...source, syncedAt } };
        }
        changed = true;
        return { ...variant, quantities: { [source.warehouseId]: Math.max(0, balance.quantity) }, daftra: { ...source, syncedAt } };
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
