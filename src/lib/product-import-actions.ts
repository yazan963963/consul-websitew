"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "./auth";
import { recordActivity } from "./activity";
import { getCatalogs, getWarehouses } from "./data";
import { getProducts, type Product } from "./products";
import { getSupabaseClient } from "./supabase/client";
import { parseUnitPrice } from "./money";
import type { CatalogInventoryItem } from "./types";

export interface ProductImportState {
  error?: string;
  saved?: number;
  published?: boolean;
}

type ImportRow = Pick<Product,
  "catalog_id" | "model_code" | "name_ar" | "name_en" | "images" | "inventory" |
  "sale_unit" | "pieces_per_unit" | "minimum_order" | "order_step" | "price_minor" | "status"
>;

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error();
  return value as Record<string, unknown>;
}

function text(value: unknown, max: number, required = true): string {
  if (value == null && !required) return "";
  if (typeof value !== "string") throw new Error();
  const trimmed = value.trim();
  if (trimmed.length > max || (required && !trimmed)) throw new Error();
  return trimmed;
}

function whole(value: unknown, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < min || value > max) throw new Error();
  return value;
}

export async function importProducts(locale: string, _previous: ProductImportState, form: FormData): Promise<ProductImportState> {
  if (locale !== "ar" && locale !== "en") return { error: "Invalid locale" };
  const access = await requirePermission(locale, "catalogs.create");
  if (!access.permissions.includes("catalogs.inventory") || !access.permissions.includes("catalogs.view")) {
    return { error: locale === "ar" ? "الاستيراد يحتاج صلاحية المنتجات والمخزون." : "Product and inventory permissions are required." };
  }
  const ar = locale === "ar";
  const publish = form.get("publish") === "on";
  if (publish && !access.permissions.includes("catalogs.edit")) {
    return { error: ar ? "النشر يحتاج صلاحية تعديل المنتجات." : "Publishing requires product editing permission." };
  }
  const raw = form.get("models");
  let payload: unknown[];
  try {
    if (typeof raw !== "string" || raw.length > 250_000) throw new Error();
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value) || value.length < 1 || value.length > 200) throw new Error();
    payload = value;
  } catch {
    return { error: ar ? "أدخل قائمة JSON صحيحة تضم من 1 إلى 200 موديل." : "Enter a valid JSON array of 1 to 200 models." };
  }

  const db = getSupabaseClient();
  if (!db) return { error: ar ? "قاعدة المنتجات غير متاحة." : "Product database unavailable." };
  try {
    const [catalogs, warehouses, existing] = await Promise.all([getCatalogs(), getWarehouses(), getProducts()]);
    const bySlug = new Map(catalogs.map(c => [c.slug, c]));
    const warehouseIds = new Map(warehouses.map(w => [w.slug, w.id]));
    const modelCodes = new Set(existing.map(p => p.model_code.trim().toUpperCase()));
    const skus = new Set(existing.flatMap(p => p.inventory.map(row => row.sku.trim().toUpperCase()).filter(Boolean)));
    const barcodes = new Set(existing.flatMap(p => p.inventory.map(row => row.barcode.trim()).filter(Boolean)));
    const rows: ImportRow[] = [];
    const slugs = new Set<string>();
    for (const [index, value] of payload.entries()) {
      try {
        const item = object(value);
        const slug = text(item.catalogSlug, 200);
        const catalog = bySlug.get(slug);
        if (!catalog || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(catalog.id)) throw new Error("catalog");
        const code = text(item.modelCode, 160).toUpperCase();
        if (modelCodes.has(code)) throw new Error("duplicate");
        modelCodes.add(code);

        if (!Array.isArray(item.images) || !item.images.length || item.images.length > 30 ||
            !item.images.every(url => typeof url === "string" && catalog.images.some(image => image.url === url))) throw new Error("image");
        const unit = item.unit;
        if (unit !== "piece" && unit !== "set" && unit !== "carton") throw new Error();
        const pieces = whole(item.piecesPerUnit, 1, 1_000_000);
        if (unit === "piece" && pieces !== 1) throw new Error();
        if (!Array.isArray(item.colors) || !item.colors.length || item.colors.length > 100) throw new Error();

        const colors = new Set<string>();
        const inventory: CatalogInventoryItem[] = item.colors.map(value => {
          const variant = object(value);
          const color = text(variant.color, 160);
          const sku = text(variant.sku, 160).toUpperCase();
          const barcode = text(variant.barcode, 160, false);
          const key = color.toLowerCase();
          if (colors.has(key) || skus.has(sku) || (barcode && barcodes.has(barcode))) throw new Error("duplicate");
          colors.add(key);
          skus.add(sku);
          if (barcode) barcodes.add(barcode);
          const quantities = Object.fromEntries(Object.entries(object(variant.stock)).map(([warehouse, quantity]) => {
            const id = warehouseIds.get(warehouse);
            if (!id || !catalog.warehouseIds.includes(id)) throw new Error("warehouse");
            return [id, whole(quantity, 0, 100_000_000)];
          }));
          if (publish && !Object.keys(quantities).length) throw new Error("warehouse");
          return { color, sku, barcode, quantities };
        });
        rows.push({
          catalog_id: catalog.id, model_code: code, name_ar: text(item.nameAr, 160), name_en: text(item.nameEn, 160, false),
          images: [...new Set(item.images as string[])], inventory, sale_unit: unit, pieces_per_unit: pieces,
          minimum_order: whole(item.minimum, 1, 1_000_000), order_step: whole(item.step, 1, 1_000_000),
          price_minor: parseUnitPrice(text(item.priceSar, 12, false)), status: publish ? "published" : "draft",
        });
        slugs.add(slug);
      } catch (error) {
        const reason = error instanceof Error ? error.message : "";
        const messages: Record<string, string> = ar ? {
          catalog: "الكتالوج غير موجود في قاعدة البيانات.",
          image: "الصور لازم تكون من الكتالوج المحدد.",
          warehouse: "راجع رصيد اللون والمستودعات المرتبطة بالكتالوج.",
          duplicate: "كود الموديل أو SKU أو الباركود أو اللون مكرر.",
        } : {
          catalog: "The catalog is not saved in the database.",
          image: "Use images that belong to the selected catalog.",
          warehouse: "Check color stock and the catalog’s warehouse assignments.",
          duplicate: "Duplicate model code, SKU, barcode, or color.",
        };
        return { error: `${ar ? "الموديل رقم" : "Model"} ${index + 1}: ${messages[reason] ?? (ar ? "راجع الحقول المطلوبة ووحدة البيع والسعر." : "Check required fields, selling unit, and price.")}` };
      }
    }
    // One insert: a failed row never leaves a partially imported batch.
    const { error } = await db.from("products").insert(rows);
    if (error) return { error: ar ? "لم تُحفظ الدفعة. راجع التكرار ثم أعد المحاولة." : "The batch was not saved. Check for conflicts and retry." };
    await recordActivity("product.batch_imported", "product", undefined, { count: rows.length, published: publish });
    for (const language of ["ar", "en"]) {
      revalidatePath(`/${language}/admin/products`);
      revalidatePath(`/${language}/admin/products/link-images`);
      if (publish) for (const slug of slugs) revalidatePath(`/${language}/catalog/${slug}`);
    }
    return { saved: rows.length, published: publish };
  } catch {
    return { error: ar ? "تعذّر الاتصال بقاعدة المنتجات. حاول لاحقاً." : "Unable to connect to the product database. Try again later." };
  }
}
