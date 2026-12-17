"use server";

import { redirect } from "next/navigation";
import sharp from "sharp";
import { requirePermission } from "./auth";
import { getCatalogById, getWarehouses } from "./data";
import { daftraProducts, daftraStock, daftraStores } from "./daftra";
import { revalidateDaftraCatalogs } from "./daftra-publication";
import { getProducts } from "./products";
import { getSupabaseClient } from "./supabase/client";

async function imageBytes(url: string) {
  const response = await fetch(url, { redirect: "error", cache: "no-store", signal: AbortSignal.timeout(10_000) });
  if (!response.ok || !response.body || !/^image\//i.test(response.headers.get("content-type") ?? "")) throw new Error("image");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > 10 * 1024 * 1024) throw new Error("image_size");
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
  return sharp(Buffer.concat(chunks), { limitInputPixels: 36_000_000 }).rotate().resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer();
}

export async function publishDaftraPage(locale: string, form: FormData) {
  const started = Date.now();
  if (locale !== "ar" && locale !== "en") throw new Error("locale");
  const access = await requirePermission(locale, "settings.manage");
  if (!["settings.view", "catalogs.inventory", "catalogs.create", "catalogs.edit"].every(p => access.permissions.some(permission => permission === p))) redirect(`/${locale}?error=forbidden`);
  const base = `/${locale}/admin/integrations`;
  const id = String(form.get("store") ?? ""), wid = String(form.get("warehouse") ?? ""), catalogId = String(form.get("catalog") ?? "");
  const page = Number(form.get("page")), q = String(form.get("q") ?? "").trim().slice(0, 120);
  const range = new URLSearchParams({ read: "1", page: String(Number.isInteger(page) && page > 0 && page <= 9999 ? page : 1), store: /^[1-9]\d{0,15}$/.test(id) ? id : "", q });
  const unit = form.get("unit"), pieces = Number(form.get("pieces")), expectedUnit = String(form.get("daftraUnit") ?? "").trim();
  const requested = new Set(form.getAll("items").map(String));
  const db = getSupabaseClient();
  if (!db || !/^[1-9]\d{0,15}$/.test(id) || !/^[\da-f-]{36}$/i.test(wid) || !/^[\da-f-]{36}$/i.test(catalogId) ||
      !Number.isInteger(page) || page < 1 || page > 9999 || !requested.size || requested.size > 25 ||
      (unit !== "set" && unit !== "piece" && unit !== "carton") || !Number.isSafeInteger(pieces) || pieces < 1 || pieces > 1000 ||
      (unit === "piece" && pieces !== 1) || expectedUnit.length > 100 || form.get("confirmed") !== "on") {
    redirect(base + "?" + range + "&import=invalid");
  }
  let saved = 0, skipped = 0, failed = false;
  try {
    const [catalog, warehouses, stores, source, stock, existing] = await Promise.all([
      getCatalogById(catalogId), getWarehouses(), daftraStores(), daftraProducts(page, 25, q), daftraStock(id), getProducts(),
    ]);
    if (!catalog?.warehouseIds.includes(wid) || !warehouses.some(w => w.id === wid) || !stores.some(s => s.id === id) || !stock.available) throw new Error("mapping");
    const codes = new Set(existing.flatMap(p => [p.model_code, ...p.inventory.map(v => v.sku)].map(s => s.toUpperCase())));
    const barcodes = new Set(existing.flatMap(p => p.inventory.map(v => v.barcode)).filter(Boolean));
    const sourceItems = new Set(existing.flatMap(p => p.inventory.flatMap(v => v.daftra ? [v.daftra.itemId] : [])));
    const selected = source.items.filter(p => requested.has(p.id));
    skipped += requested.size - selected.length;
    for (const item of selected) {
      const balance = stock.balances.get(item.id);
      const modelCode = "DF-" + item.id;
      const sku = item.sku.toUpperCase() || item.barcode || modelCode;
      if (Date.now() - started > 90_000 || !item.name || !item.image || !balance || balance.quantity == null || !Number.isSafeInteger(balance.quantity) ||
          balance.quantity < 1 || balance.unit !== expectedUnit || sourceItems.has(item.id) || codes.has(modelCode) ||
          codes.has(sku) || (item.barcode && barcodes.has(item.barcode))) {
        skipped++;
        continue;
      }
      try {
        const bytes = await imageBytes(item.image);
        const name = "daftra/" + item.id + ".webp";
        const bucket = db.storage.from("catalog-images");
        // Keep a local copy; Daftra's response can contain expiring signed URLs.
        const upload = await bucket.upload(name, bytes, { contentType: "image/webp", upsert: true });
        if (upload.error) throw new Error("upload");
        const now = new Date().toISOString();
        const { error } = await db.from("products").insert({
          catalog_id: catalog.id, model_code: modelCode,
          name_ar: item.name.slice(0, 160), name_en: item.name.slice(0, 160),
          sale_unit: unit, pieces_per_unit: pieces, minimum_order: 1, order_step: 1,
          images: [bucket.getPublicUrl(name).data.publicUrl], price_minor: null, status: "published", updated_at: now,
          inventory: [{ color: locale === "ar" ? "حسب الصنف" : "As listed", sku, barcode: item.barcode,
            quantities: { [wid]: balance.quantity }, daftra: { itemId: item.id, storeId: id, warehouseId: wid, unit: expectedUnit, syncedAt: now } }],
        });
        if (error) throw new Error("save");
        saved++;
        codes.add(modelCode);
        codes.add(sku);
        if (item.barcode) barcodes.add(item.barcode);
      } catch { skipped++; }
    }
  } catch { failed = true; }
  if (saved) revalidateDaftraCatalogs();
  range.set("import", failed ? "failed" : "done");
  range.set("saved", String(saved));
  range.set("skipped", String(skipped));
  redirect(base + "?" + range);
}
