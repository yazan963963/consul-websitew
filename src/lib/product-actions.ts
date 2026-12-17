"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requirePermission } from "./auth";
import { getCatalogById } from "./data";
import { getProduct, getProducts, type Product } from "./products";
import { getSupabaseClient } from "./supabase/client";
import { selectedFiles, uploadFile } from "./uploads";
import { recordActivity } from "./activity";
import {parseUnitPrice} from './money';

export async function saveProduct(locale: string, id: string | null, form: FormData) {
  if (locale !== "ar" && locale !== "en") throw new Error("Invalid locale");
  const access = await requirePermission(locale, id ? "catalogs.edit" : "catalogs.create");
  const base = `/${locale}/admin/products/${id ?? "new"}`;
  const failure=(error:string)=>{
    const query=new URLSearchParams({error});
    if(!id){
      query.set('catalog',String(form.get('catalog_id')??''));
      const image=String(form.get('source_image')??'');
      if(image&&image.length<=2048)query.set('image',image);
    }
    return base+'?'+query.toString();
  };
  const current = id ? await getProduct(id) : null;
  if (id && !current) redirect(`/${locale}/admin/products`);
  const text = (key: string) => String(form.get(key) ?? "").trim();
  const whole = (key: string) => Number(text(key));
  const catalog = await getCatalogById(text("catalog_id"));
  const unit = text("sale_unit");
  const status = text("status");
  const numbers = [whole("pieces_per_unit"), whole("minimum_order"), whole("order_step")];
  let priceMinor:number|null;
  try{priceMinor=form.has('unit_price')?parseUnitPrice(text('unit_price')):current?.price_minor??null;}
  catch{redirect(failure('price'));}
  if (!catalog || catalog.id.startsWith("imported-") || !text("name_ar") || !text("model_code") ||
      !["piece","set","carton"].includes(unit) || !["draft","published","archived"].includes(status) ||
      numbers.some(n => !Number.isSafeInteger(n) || n < 1 || n > 1000000) ||
      (unit === "piece" && numbers[0] !== 1)) redirect(failure('invalid'));

  let inventory = current?.inventory ?? [];
  if (access.permissions.includes("catalogs.inventory")) {
    try {
      const raw = JSON.parse(text("inventory") || "[]");
      if (!Array.isArray(raw) || raw.length > 100) throw new Error();
      inventory = raw.map(item => {
        if (!item || typeof item.color !== "string" || !item.color.trim()) throw new Error();
        const sku=String(item.sku ?? "").trim().toUpperCase(),barcode=String(item.barcode ?? "").trim();
        const linked=current?.inventory.find(v=>v.daftra&&v.sku===sku&&v.barcode===barcode);
        if(linked?.daftra && current?.catalog_id===catalog.id && current.sale_unit===unit &&
          current.pieces_per_unit===numbers[0] && (linked.daftra.locations ?? [linked.daftra]).every(location => catalog.warehouseIds.includes(location.warehouseId))){
          return {...linked,color:item.color.trim()};
        }
        const quantities: Record<string, number> = {};
        for (const warehouseId of catalog.warehouseIds) {
          const n = Number(item.quantities?.[warehouseId] ?? 0);
          if (!Number.isSafeInteger(n) || n < 0 || n > 100000000) throw new Error();
          quantities[warehouseId] = n;
        }
        return { color:item.color.trim(), sku, barcode, quantities };
      });
      if (new Set(inventory.map(v => v.color.toLowerCase())).size !== inventory.length) throw new Error();
    } catch { redirect(failure('invalid')); }
  } else if (current && current.catalog_id !== catalog.id) {
    // Moving an existing product changes its warehouse inventory scope.
    redirect(failure('inventory'));
  }
  const others = (await getProducts()).filter(p => p.id !== id);
  const codes = inventory.flatMap(v => v.sku ? [v.sku] : []);
  const barcodes = inventory.flatMap(v => v.barcode ? [v.barcode] : []);
  if (new Set(codes).size !== codes.length || new Set(barcodes).size !== barcodes.length ||
    others.some(p => p.model_code.toUpperCase() === text("model_code").toUpperCase() || p.inventory.some(v => (v.sku && codes.includes(v.sku)) || (v.barcode && barcodes.includes(v.barcode))))) redirect(failure('duplicate'));

  const files = selectedFiles(form, "images");
  const allowedImages = new Set([...(current?.images ?? []), ...catalog.images.map(i => i.url)]);
  const existing = form.getAll("existing_images").map(String);
  if (existing.some(url => !allowedImages.has(url))) redirect(failure('invalid'));
  if (status === "published" && (!inventory.length || inventory.some(v => !v.sku) || (!files.length && !existing.length))) redirect(failure('publish'));
  const images = files.length ? await Promise.all(files.map(file => uploadFile(file,"image"))) : existing;
  const row = {
    catalog_id:catalog.id, model_code:text("model_code").toUpperCase(), name_ar:text("name_ar"), name_en:text("name_en"),
    description_ar:text("description_ar"), description_en:text("description_en"), sale_unit:unit as Product["sale_unit"],
    pieces_per_unit:numbers[0], minimum_order:numbers[1], order_step:numbers[2], price_minor:priceMinor, images, inventory,
    status, updated_at:new Date().toISOString(),
  };
  const client = getSupabaseClient();
  if (!client) throw new Error("Product database is not configured");
  const result = current?.updated_at
    ? await client.from("products").update(row).eq("id",id).eq("updated_at",current.updated_at).select("id").maybeSingle()
    : id ? await client.from("products").update(row).eq("id",id) : await client.from("products").insert(row);
  if (result.error || current?.updated_at && !result.data) redirect(failure('save'));
  await recordActivity(id ? "product.updated" : "product.created", "product", id ?? row.model_code);
  revalidatePath(`/${locale}/admin/products`);
  revalidatePath(`/${locale}/admin/products/link-images`);
  revalidatePath(`/${locale}/cart`);revalidatePath(`/${locale}/checkout`);
  revalidatePath(`/${locale}/catalog/${catalog.slug}`);
  if (current && current.catalog_id !== catalog.id) {
    const oldCatalog = await getCatalogById(current.catalog_id);
    if (oldCatalog) revalidatePath(`/${locale}/catalog/${oldCatalog.slug}`);
  }
  if(text('after_save')==='images')redirect(`/${locale}/admin/products/link-images?`+new URLSearchParams({catalog:catalog.id,saved:'1',state:'needs'}));
  redirect(`/${locale}/admin/products?saved=1`);
}
