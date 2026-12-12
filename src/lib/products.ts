import "server-only";
import { getSupabaseClient } from "./supabase/client";
import type { CatalogInventoryItem } from "./types";

export interface Product {
  id: string; catalog_id: string; model_code: string; name_ar: string; name_en: string;
  description_ar: string; description_en: string; sale_unit: "piece" | "set" | "carton";
  pieces_per_unit: number; minimum_order: number; order_step: number;
  price_minor: number|null;
  images: string[]; inventory: CatalogInventoryItem[];
  status: "draft" | "published" | "archived";
}

export async function getProducts(catalogId?: string): Promise<Product[]> {
  const client = getSupabaseClient();
  if (!client) throw new Error("Product database is not configured");
  let query = client.from("products").select("*").order("created_at", { ascending: false });
  if (catalogId) query = query.eq("catalog_id", catalogId);
  const { data, error } = await query;
  if (error) throw new Error("Unable to load products", { cause: error });
  return data as Product[];
}

export async function getProduct(id: string): Promise<Product | null> {
  const client = getSupabaseClient();
  if (!client) throw new Error("Product database is not configured");
  const { data, error } = await client.from("products").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error("Unable to load product", { cause: error });
  return data as Product | null;
}
