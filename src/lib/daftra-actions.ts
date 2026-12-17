"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "./auth";
import { recordActivity } from "./activity";
import { getCatalogs, getWarehouses } from "./data";
import { daftraCatalog, daftraError, daftraStock, daftraStores } from "./daftra";
import { getProducts } from "./products";
import { getSupabaseClient } from "./supabase/client";

export interface DaftraSyncState {
  error?: string;
  report?: { read: number; matched: number; skipped: number; updated: number; conflicts: number; applied: boolean };
}

export async function syncDaftraStock(locale: string, _previous: DaftraSyncState, form: FormData): Promise<DaftraSyncState> {
  if (locale !== "ar" && locale !== "en") return { error: "Invalid locale" };
  const access = await requirePermission(locale, "settings.manage");
  const ar = locale === "ar";
  if (!access.permissions.includes("settings.view") || !access.permissions.includes("catalogs.inventory")) {
    return { error: ar ? "تحتاج صلاحية إدارة الإعدادات والمخزون." : "Settings and inventory permissions are required." };
  }
  const targetId = String(form.get("warehouse") ?? "");
  const sourceId = String(form.get("store") ?? "");
  const applied = form.get("mode") === "apply";
  if (!/^[1-9][0-9]{0,15}$/.test(sourceId) || !/^[0-9a-f-]{36}$/i.test(targetId) ||
    (applied && form.get("confirmUnits") !== "on")) {
    return { error: ar ? "حدّد المستودعين وأكّد تطابق وحدات البيع قبل التطبيق." : "Select both warehouses and confirm matching selling units before applying." };
  }
  const db = getSupabaseClient();
  if (!db) return { error: ar ? "قاعدة الموقع غير متاحة." : "Website database is unavailable." };
  let report: DaftraSyncState["report"];
  const changed = new Set<string>();
  let writeStarted = false;
  try {
    const [sourceStores, warehouses, catalogs, products] = await Promise.all([
      daftraStores(), getWarehouses(), getCatalogs(), getProducts(),
    ]);
    if (!sourceStores.some(s => s.id === sourceId) || !warehouses.some(w => w.id === targetId)) {
      return { error: ar ? "أحد المستودعين غير متاح." : "One of the selected warehouses is unavailable." };
    }
    const [remote, stock] = await Promise.all([daftraCatalog(), daftraStock(sourceId)]);
    const bySku = new Map<string, Set<string>>();
    const byBarcode = new Map<string, Set<string>>();
    function add(index: Map<string, Set<string>>, key: string, id: string) {
      if (!key) return;
      const matches = index.get(key) ?? new Set<string>();
      matches.add(id);
      index.set(key, matches);
    }
    for (const item of remote) {
      add(bySku, item.sku.toUpperCase(), item.id);
      add(byBarcode, item.barcode, item.id);
    }
    const scoped = new Map(catalogs.filter(c => c.warehouseIds.includes(targetId)).map(c => [c.id, c.slug]));
    report = { read: remote.length, matched: 0, skipped: 0, updated: 0, conflicts: 0, applied };
    // Reusing one Daftra item for multiple local colors could double-count the same stock.
    const candidates = new Map<string, { product: (typeof products)[number]; index: number; quantity: number }[]>();
    for (const product of products) {
      if (product.status === "archived" || !scoped.has(product.catalog_id)) continue;
      for (const [index, variant] of product.inventory.entries()) {
        if (variant.daftra) continue; // Linked variants are owned by the scheduled source.
        const sku = bySku.get(variant.sku.trim().toUpperCase());
        const barcode = byBarcode.get(variant.barcode.trim());
        const ids = new Set([...(sku ?? []), ...(barcode ?? [])]);
        const id = [...ids][0];
        const balance = stock.balances.get(id)?.quantity;
        if (ids.size !== 1 || balance == null || !Number.isSafeInteger(balance)) {
          report.skipped++;
          continue;
        }
        const matches = candidates.get(id) ?? [];
        matches.push({ product, index, quantity: Math.max(0, balance) });
        candidates.set(id, matches);
      }
    }
    if (applied && !stock.available) {
      return { error: ar ? "التقرير أعطى الرصيد الفعلي فقط، مو المتاح للبيع. فعّل إظهار الرصيد المتاح في دفترة قبل التطبيق." : "The report returned on-hand stock only. Enable available stock in Daftra before applying." };
    }
    const updates = new Map<string, { product: (typeof products)[number]; inventory: (typeof products)[number]["inventory"] }>();
    for (const matches of candidates.values()) {
      if (matches.length !== 1) {
        report.skipped += matches.length;
        continue;
      }
      const [{ product, index, quantity }] = matches;
      report.matched++;
      if (!applied || product.inventory[index].quantities[targetId] === quantity) continue;
      const update = updates.get(product.id) ?? { product, inventory: [...product.inventory] };
      const variant = product.inventory[index];
      update.inventory[index] = { ...variant, quantities: { ...variant.quantities, [targetId]: quantity } };
      updates.set(product.id, update);
    }
    for (const { product, inventory } of updates.values()) {
      if (!product.updated_at) { report.conflicts++; continue; }
      writeStarted = true;
      const result = await db.from("products").update({ inventory, updated_at: new Date().toISOString() })
        .eq("id", product.id).eq("updated_at", product.updated_at).eq("status", product.status)
        .select("id").maybeSingle();
      if (result.error) throw new Error("write");
      if (!result.data) { report.conflicts++; continue; }
      report.updated++;
      changed.add(scoped.get(product.catalog_id)!);
    }
    if (applied) await recordActivity("daftra.stock_sync", "warehouse", targetId, { ...report, sourceId });
    return { report };
  } catch (error) {
    return { report, error: writeStarted
      ? (ar ? "توقّف التحديث أثناء الحفظ؛ ممكن تكون تغيّرت بعض السجلات. راجع النتيجة قبل الإعادة." : "The sync stopped during saving. Some records may have changed; review before retrying.")
      : daftraError(error, ar) };
  } finally {
    for (const slug of changed) for (const lang of ["ar", "en"]) revalidatePath(`/${lang}/catalog/${slug}`);
    if (changed.size) for (const lang of ["ar", "en"]) {
      revalidatePath(`/${lang}/cart`);
      revalidatePath(`/${lang}/checkout`);
      revalidatePath(`/${lang}/admin/products`);
    }
  }
}
