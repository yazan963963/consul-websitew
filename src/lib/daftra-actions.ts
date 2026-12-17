"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "./auth";
import { recordActivity } from "./activity";
import { getCatalogs, getWarehouses } from "./data";
import { daftraError, daftraItemIds, daftraStock } from "./daftra";
import { getDaftraSalesStores, isDaftraSalesStore } from "./daftra-warehouse-scope";
import { getProducts, type Product } from "./products";
import { getSupabaseClient } from "./supabase/client";

export interface DaftraSyncState {
  error?: string;
  report?: { read: number; matched: number; unmatched: number; ambiguous: number; unverified: number; updated: number; conflicts: number; applied: boolean; available: boolean };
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
  const catalogId = String(form.get("catalog") ?? "");
  const applied = form.get("mode") === "apply";
  if (!isDaftraSalesStore(sourceId) || !/^[0-9a-f-]{36}$/i.test(targetId) ||
    (applied && form.get("confirmUnits") !== "on")) {
    return { error: ar ? "حدّد المستودعين وأكّد تطابق وحدات البيع قبل التطبيق." : "Select both warehouses and confirm matching selling units before applying." };
  }
  const db = getSupabaseClient();
  if (!db) return { error: ar ? "قاعدة الموقع غير متاحة." : "Website database is unavailable." };
  let report: DaftraSyncState["report"];
  const changed = new Set<string>();
  let writeStarted = false;
  let stage: "site" | "warehouses" | "balances" | "matching" = "site";
  const deadline = Date.now() + 80_000;
  try {
    const [warehouses, catalogs, products] = await Promise.all([getWarehouses(), getCatalogs(), getProducts()]);
    const scoped = new Map(catalogs.filter(c => c.warehouseIds.includes(targetId) && (!catalogId || c.id === catalogId)).map(c => [c.id, c.slug]));
    stage = "warehouses";
    if (!warehouses.some(w => w.id === targetId) || !(await getDaftraSalesStores()).some(s => s.id === sourceId && s.warehouseId === targetId)) {
      return { error: ar ? "أحد المستودعين غير متاح." : "One of the selected warehouses is unavailable." };
    }
    if (!scoped.size) return { error: ar ? "ما في كتالوج مرتبط بمستودع الموقع المحدّد." : "No catalog is assigned to the selected website warehouse." };
    const active = products.filter(product => product.status !== "archived");
    const owners = new Map<string, number>();
    const localCodes = new Map<string, number>();
    const fields = (variant: Product["inventory"][number]) => [["product_code", variant.sku.trim()], ["barcode", variant.barcode.trim()]] as const;
    const keyOf = (field: "product_code" | "barcode", value: string) => `${field}:${field === "product_code" ? value.toUpperCase() : value}`;
    for (const product of active) for (const variant of product.inventory) {
      if (variant.daftra) owners.set(variant.daftra.itemId, (owners.get(variant.daftra.itemId) ?? 0) + 1);
      for (const [field, value] of fields(variant)) if (value) {
        const key = keyOf(field, value);
        localCodes.set(key, (localCodes.get(key) ?? 0) + 1);
      }
    }
    const variants = active.filter(product => scoped.has(product.catalog_id)).flatMap(product => product.inventory.flatMap((variant, index) =>
      variant.daftra && (variant.daftra.locations || variant.daftra.storeId !== sourceId || variant.daftra.warehouseId !== targetId) ? [] : [{ product, variant, index }]));
    const queries = new Map<string, ReturnType<typeof fields>[number]>();
    for (const { variant } of variants) if (!variant.daftra) for (const [field, value] of fields(variant)) {
      if (value) queries.set(keyOf(field, value), [field, value]);
    }
    if (queries.size > 100) return { error: ar ? "في أكثر من 100 رمز بحاجة للمطابقة. اختر كتالوج واحد لتقليل الدفعة." : "More than 100 codes need matching. Select one catalog to reduce the batch." };
    report = { read: variants.length, matched: 0, unmatched: 0, ambiguous: 0, unverified: 0, updated: 0, conflicts: 0, applied, available: false };
    if (!variants.length) return { report };
    stage = "balances";
    const stock = await daftraStock(sourceId);
    report.available = stock.available;
    if (applied && !stock.available) {
      return { error: ar ? "التقرير أعطى الرصيد الفعلي فقط، مو المتاح للبيع. فعّل إظهار الرصيد المتاح في دفترة قبل التطبيق." : "The report returned on-hand stock only. Enable available stock in Daftra before applying." };
    }
    stage = "matching";
    const results = new Map<string, Set<string> | null>();
    const jobs = [...queries];
    for (let i = 0; i < jobs.length; i += 5) {
      if (Date.now() >= deadline) throw new Error("matching_timeout");
      await Promise.all(jobs.slice(i, i + 5).map(async ([key, [field, value]]) => results.set(key, await daftraItemIds(field, value))));
    }
    // Reusing one Daftra item for multiple local colors could double-count the same stock.
    const candidates = new Map<string, { product: Product; index: number }[]>();
    for (const { product, variant, index } of variants) {
      const ids = new Set<string>();
      let ambiguous = false;
      if (variant.daftra) ids.add(variant.daftra.itemId);
      else for (const [field, value] of fields(variant)) if (value) {
        const key = keyOf(field, value);
        const matches = results.get(key);
        if (matches == null || (matches.size && (localCodes.get(key) ?? 0) > 1)) ambiguous = true;
        for (const id of matches ?? []) ids.add(id);
      }
      const [id] = ids;
      if (ambiguous || ids.size > 1 || (id && (owners.get(id) ?? 0) > (variant.daftra ? 1 : 0))) { report.ambiguous++; continue; }
      if (!id) { report.unmatched++; continue; }
      const matches = candidates.get(id) ?? [];
      matches.push({ product, index });
      candidates.set(id, matches);
    }
    const updates = new Map<string, { product: Product; inventory: Product["inventory"] }>();
    const syncedAt = new Date().toISOString();
    for (const [itemId, matches] of candidates) {
      if (matches.length !== 1) {
        report.ambiguous += matches.length;
        continue;
      }
      const [{ product, index }] = matches;
      const variant = product.inventory[index];
      const balance = stock.balances.get(itemId);
      if (!balance || balance.quantity == null || !Number.isSafeInteger(balance.quantity) || (variant.daftra && variant.daftra.unit !== balance.unit)) {
        report.unverified++;
        continue;
      }
      report.matched++;
      if (!applied) continue;
      const update = updates.get(product.id) ?? { product, inventory: [...product.inventory] };
      update.inventory[index] = { ...variant, quantities: { [targetId]: Math.max(0, balance.quantity) },
        daftra: { itemId, storeId: sourceId, warehouseId: targetId, unit: balance.unit, syncedAt } };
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
    const message = error instanceof Error ? error.message : "";
    const code = /^(http_\d{3}|missing_key|warehouse_column|shape|timeout|connection|page_limit|matching_timeout|write)$/.test(message) ? message : "unknown";
    console.warn("Daftra stock matching failed", { stage: writeStarted ? "save" : stage, code });
    if (writeStarted) return { report, error: ar ? "توقّف التحديث أثناء الحفظ؛ ممكن تكون تغيّرت بعض السجلات. راجع النتيجة قبل الإعادة." : "The sync stopped during saving. Some records may have changed; review before retrying." };
    const step = stage === "site" ? (ar ? "قراءة بيانات الموقع" : "Read website data") : stage === "warehouses" ? (ar ? "التحقق من المستودعات" : "Check warehouses") : stage === "balances" ? (ar ? "قراءة تقرير الأرصدة" : "Read stock report") : (ar ? "مطابقة الرموز" : "Match codes");
    const detail = code === "matching_timeout" ? (ar ? "المطابقة أخذت وقتاً طويلاً. جرّب كتالوج واحد." : "Matching took too long. Try one catalog.") : code === "unknown" && stage === "site" ? (ar ? "تعذّرت قراءة بيانات الموقع. لم تتغيّر الأرصدة." : "Unable to read website data. Stock was not changed.") : daftraError(error, ar);
    return { error: `${step}: ${detail}` };
  } finally {
    for (const slug of changed) for (const lang of ["ar", "en"]) revalidatePath(`/${lang}/catalog/${slug}`);
    if (changed.size) for (const lang of ["ar", "en"]) {
      revalidatePath(`/${lang}/cart`);
      revalidatePath(`/${lang}/checkout`);
      revalidatePath(`/${lang}/admin/products`);
    }
  }
}
