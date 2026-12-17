"use server";

import { redirect } from "next/navigation";
import { requirePermission } from "./auth";
import { getCatalogById, getWarehouses } from "./data";
import { daftraProducts, daftraStock, daftraStores } from "./daftra";
import { revalidateDaftraCatalogs } from "./daftra-publication";
import { getProducts } from "./products";
import { getSupabaseClient } from "./supabase/client";

async function imageBytes(url: string) {
  const response = await fetch(url, { redirect: "error", cache: "no-store", signal: AbortSignal.timeout(10_000) });
  const contentType = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (!response.ok || !response.body || (contentType !== "image/png" && contentType !== "image/jpeg" && contentType !== "image/webp")) throw new Error("image");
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
  // Save only recognized raster formats, without a platform-native image codec.
  const bytes = Buffer.concat(chunks);
  if (contentType === "image/png" && bytes.length >= 45 &&
      bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) &&
      bytes.toString("ascii", 12, 16) === "IHDR" && bytes.toString("ascii", bytes.length - 8, bytes.length - 4) === "IEND") {
    return { bytes, contentType, extension: "png" };
  }
  if (contentType === "image/jpeg" && bytes.length >= 12 &&
      bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff &&
      bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9) {
    return { bytes, contentType, extension: "jpg" };
  }
  if (contentType === "image/webp" && bytes.length >= 20 &&
      bytes.toString("ascii", 0, 4) === "RIFF" && bytes.readUInt32LE(4) + 8 === bytes.length &&
      bytes.toString("ascii", 8, 12) === "WEBP" && ["VP8 ", "VP8L", "VP8X"].includes(bytes.toString("ascii", 12, 16))) {
    return { bytes, contentType, extension: "webp" };
  }
  throw new Error("image");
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
        const { bytes, contentType, extension } = await imageBytes(item.image);
        const name = "daftra/" + item.id + "." + extension;
        const bucket = db.storage.from("catalog-images");
        // Keep a local copy; Daftra's response can contain expiring signed URLs.
        const upload = await bucket.upload(name, bytes, { contentType, upsert: true });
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
