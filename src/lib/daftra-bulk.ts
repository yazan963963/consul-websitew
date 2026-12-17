"use server";

import { requirePermission } from "./auth";
import { daftraError, daftraProductImage, daftraProducts, daftraStock, daftraStocks } from "./daftra";
import { getDaftraSalesStores } from "./daftra-warehouse-scope";
import { imageBytes } from "./daftra-image";
import { revalidateDaftraCatalogs } from "./daftra-publication";
import { getProducts, type Product } from "./products";
import { getSupabaseClient } from "./supabase/client";
import { createHash } from "node:crypto";

const PAGE_SIZE = 50;
const SLUG_PREFIX = "daftra-import-";
type Counts = { scanned: number; imported: number; linked: number; existing: number; noImage: number; noStock: number; conflicts: number; errors: number };

export async function importDaftraBatch(locale: string, page: number, offset: number) {
  if (!['ar', 'en'].includes(locale) || !Number.isInteger(page) || page < 1 || page > 9999 || !Number.isInteger(offset) || offset < 0 || offset >= PAGE_SIZE) throw new Error("Invalid import cursor");
  const ar = locale === "ar";
  const access = await requirePermission(locale, "settings.manage");
  if (!(["settings.view", "catalogs.inventory", "catalogs.create", "catalogs.edit", "warehouses.manage", "categories.manage"] as const).every(p => access.permissions.includes(p))) throw new Error("Import permission required");
  const db = getSupabaseClient();
  if (!db) throw new Error("Website database unavailable");
  const totals: Counts = { scanned: 0, imported: 0, linked: 0, existing: 0, noImage: 0, noStock: 0, conflicts: 0, errors: 0 };
  const stop = Date.now() + 80_000;
  let cursor = offset;
  let storeCount = 0;
  let sourceTotal: number | null = null;
  let stage = "read";
  try {
    const [stores, source, existing] = await Promise.all([getDaftraSalesStores(), daftraProducts(page, PAGE_SIZE), getProducts()]);
    storeCount = stores.length;
    sourceTotal = source.total;
    if (!stores.length || (source.next && !source.items.length) || source.items.length > PAGE_SIZE) throw new Error("shape");
    if (offset > source.items.length) throw new Error("shape");
    stage = "balances";
    const reports = new Map<string, Awaited<ReturnType<typeof daftraStock>>>();
    for (let i = 0; i < stores.length; i += 12) {
      if (Date.now() >= stop - 25_000) throw new Error("timeout");
      const ids = stores.slice(i, i + 12).map(store => store.id);
      try { for (const entry of await daftraStocks(ids)) reports.set(...entry); }
      catch (error) {
        if (!(error instanceof Error) || !["http_400", "warehouse_column", "http_422"].includes(error.message)) throw error;
        for (let j = 0; j < ids.length; j += 4) {
          if (Date.now() >= stop - 25_000) throw new Error("timeout");
          await Promise.all(ids.slice(j, j + 4).map(async id => reports.set(id, await daftraStock(id))));
        }
      }
    }
    if (reports.size !== stores.length || [...reports.values()].some(report => !report.available)) throw new Error("on_hand_only");

    const models = new Map(existing.map(p => [p.model_code.toUpperCase(), p]));
    const linked = new Map(existing.flatMap(p => p.inventory.flatMap(v => v.daftra ? [[v.daftra.itemId, p] as const] : [])));
    const skuUsed = new Set(existing.flatMap(p => p.inventory.map(v => v.sku.toUpperCase()).filter(Boolean)));
    const barcodeUsed = new Set(existing.flatMap(p => p.inventory.map(v => v.barcode).filter(Boolean)));
    stage = "save";
    const checkedAt = new Date().toISOString();
    const mapping = stores.map(store => ({ storeId: store.id, warehouseId: store.warehouseId, syncedAt: checkedAt }));
    const sectionRequests = new Map<string, Promise<string>>();

    function catalogFor(category: string, image: string) {
      const slug = SLUG_PREFIX + createHash("sha256").update(category).digest("hex").slice(0, 20);
      let entry = sectionRequests.get(slug);
      if (!entry) {
        entry = (async () => {
          const names = { name_ar: category || "أصناف بلا تصنيف في دفترة", name_en: category || "Uncategorized in Daftra" };
          const createCategory = await db!.from("categories").upsert({ slug, ...names }, { onConflict: "slug", ignoreDuplicates: true });
          const categoryRow = await db!.from("categories").select("id").eq("slug", slug).single();
          if (createCategory.error || categoryRow.error || !categoryRow.data) throw new Error("category_write");
          const createCatalog = await db!.from("catalogs").upsert({ slug, category_id: categoryRow.data.id, ...names, cover_url: image, sort_order: 500 }, { onConflict: "slug", ignoreDuplicates: true });
          const section = await db!.from("catalogs").select("id").eq("slug", slug).single();
          if (createCatalog.error || section.error || !section.data) throw new Error("catalog_write");
          const id = String(section.data.id);
          const links = await db!.from("catalog_warehouses").upsert([...new Set(mapping.map(location => location.warehouseId))].map(warehouse_id => ({ catalog_id: id, warehouse_id })), { onConflict: "catalog_id,warehouse_id", ignoreDuplicates: true });
          if (links.error) throw new Error("catalog_warehouses");
          return id;
        })();
        sectionRequests.set(slug, entry);
      }
      return entry;
    }

    async function publish(item: (typeof source.items)[number], current: Product | undefined, sku: string, barcode: string, category: string, unit: string, quantities: Record<string, number>, balances: (typeof mapping[number] & { quantity: number })[]) {
      const reference = { itemId: item.id, ...mapping[0], unit, locations: balances };
      const modelCode = "DF-" + item.id;
      const alreadyImported = Boolean(current?.inventory[0]?.daftra?.locations);
      let picture = alreadyImported ? current?.images[0] : undefined;
      if (!picture) {
        let photo;
        try { photo = await imageBytes(item.image); }
        catch {
          if (current?.images[0]) picture = current.images[0];
          else {
            try {
              const signedImage = await daftraProductImage(item.id);
              if (!signedImage || signedImage === item.image) throw new Error();
              photo = await imageBytes(signedImage);
            } catch { throw new Error("image_read"); }
          }
        }
        if (photo) {
          const path = `daftra-bulk/${item.id}.${photo.extension}`;
          const bucket = db!.storage.from("catalog-images");
          const upload = await bucket.upload(path, photo.bytes, { contentType: photo.contentType, upsert: true });
          if (upload.error) throw new Error("image_save");
          picture = bucket.getPublicUrl(path).data.publicUrl;
        }
      }
      if (!picture) throw new Error("image_read");
      const catalogId = await catalogFor(category, picture);
      if (current) {
        const result = await db!.from("products").update({ catalog_id: catalogId, updated_at: checkedAt,
          inventory: [{ ...current.inventory[0], quantities, daftra: reference }] })
          .eq("id", current.id).eq("updated_at", current.updated_at!).eq("status", "published").select("id").maybeSingle();
        if (result.error || !result.data) throw new Error("product_update");
        totals.linked++;
      } else {
        const name = item.name.slice(0, 160);
        const isSet = /^(set|طقم|مجموعة)$/iu.test(unit);
        const isCarton = /^(carton|ctn|كرتون|كرتونة)$/iu.test(unit);
        const result = await db!.from("products").upsert({
          catalog_id: catalogId, model_code: modelCode, name_ar: name, name_en: name,
          sale_unit: isSet ? "set" : isCarton ? "carton" : "piece", pieces_per_unit: 1, minimum_order: 1, order_step: 1,
          status: "published", price_minor: null, images: [picture], updated_at: checkedAt,
          inventory: [{ color: ar ? "حسب الصنف" : "As listed", sku, barcode, quantities, daftra: reference }],
        }, { onConflict: "model_code", ignoreDuplicates: true }).select("id").maybeSingle();
        if (result.error) throw new Error("product_insert");
        if (result.data) totals.imported++;
        else totals.existing++;
      }
    }

    for (; cursor < source.items.length; ) {
      if (Date.now() >= stop - 13_000) { if (cursor === offset) throw new Error("timeout"); break; }
      const group = source.items.slice(cursor, cursor + 6);
      await Promise.all(group.map(async item => {
        totals.scanned++;
        if (!item.name || (item.type && item.type !== "1" && item.type !== "3")) { totals.conflicts++; return; }
        const records = mapping.map(location => reports.get(location.storeId)!.balances.get(item.id));
        const units = new Set(records.flatMap(row => row ? [row.unit] : []));
        const categories = new Set(records.flatMap(row => row?.category ? [row.category] : []));
        if (units.size > 1 || categories.size > 1) { totals.conflicts++; return; }
        const unit = [...units][0] ?? "";
        const quantities: Record<string, number> = {};
        const balances = mapping.map((location, index) => {
          const qty = records[index]?.quantity;
          const quantity = qty != null && Number.isSafeInteger(qty) ? Math.max(0, qty) : 0;
          quantities[location.warehouseId] = (quantities[location.warehouseId] ?? 0) + quantity;
          return { ...location, quantity };
        });
        if (!Object.values(quantities).some(q => q > 0)) { totals.noStock++; return; }
        const category = ([...categories][0] || item.category).replace(/^(?:0|null|—|-)$/i, "").normalize("NFC").slice(0, 160);
        const modelCode = "DF-" + item.id;
        const current = models.get(modelCode);
        const sku = item.sku.toUpperCase() || item.barcode || modelCode;
        const previousLocations = current?.inventory[0]?.daftra?.locations;
        if (current?.status === "published" && current.inventory[0]?.daftra?.itemId === item.id && previousLocations && previousLocations.length === mapping.length && previousLocations.every(location => mapping.some(next => next.storeId === location.storeId && next.warehouseId === location.warehouseId))) { totals.existing++; return; }
        if (current ? (!current.updated_at || current.status !== "published" || current.inventory.length !== 1 || current.inventory[0].daftra?.itemId !== item.id || current.inventory[0].daftra.unit !== unit)
          : (linked.has(item.id) || skuUsed.has(sku) || Boolean(item.barcode && barcodeUsed.has(item.barcode)))) { totals.conflicts++; return; }
        let image = item.image;
        if (!image) {
          try { image = await daftraProductImage(item.id); }
          catch (error) {
            totals.errors++;
            const code = error instanceof Error ? error.message : "";
            console.warn("Daftra image lookup failed", { itemId: item.id, code: /^(http_\d{3}|shape|connection|timeout)$/.test(code) ? code : "unknown" });
            return;
          }
        }
        if (!image) { totals.noImage++; return; }
        if (!current) { skuUsed.add(sku); if (item.barcode) barcodeUsed.add(item.barcode); }
        try { await publish({ ...item, image }, current, sku, item.barcode, category, unit, quantities, balances); }
        catch (error) { totals.errors++; console.warn("Daftra import item skipped", { itemId: item.id, code: error instanceof Error && /^(image_read|image_save|category_write|catalog_write|catalog_warehouses|product_update|product_insert)$/.test(error.message) ? error.message : "unknown" }); }
      }));
      cursor += group.length;
    }
    const next = cursor < source.items.length ? { page, offset: cursor } : source.next ? { page: page + 1, offset: 0 } : null;
    return { next, totals, storeCount, sourceTotal, error: "" };
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    console.warn("Daftra bulk batch stopped", { page, stage, code: /^(?:http_\d{3}|shape|timeout|connection|warehouse_column|on_hand_only|website_write|website_warehouses)$/.test(code) ? code : "unknown" });
    const message = code === "sales_mapping" ? (ar ? "تعذّر العثور على أحد مستودعات البيع المعتمدة أو ربطه بفرع الموقع." : "A confirmed sales warehouse or its website branch could not be found.") : code === "on_hand_only" ? (ar ? "دفترة ما أعطت الرصيد المتاح للبيع لكل المستودعات. ما تم نشر أي صنف من هالدفعة." : "Not all warehouses returned available-to-sell stock. No items were published in this batch.")
      : stage === "save" && code !== "timeout" ? (ar ? "تعذّر تجهيز المستودعات أو حفظ هالدفعة بالموقع." : "Unable to prepare warehouses or save this batch.") : daftraError(error, ar);
    return { next: { page, offset: cursor }, totals, storeCount, sourceTotal, error: message };
  } finally {
    if (totals.imported || totals.linked) revalidateDaftraCatalogs();
  }
}
