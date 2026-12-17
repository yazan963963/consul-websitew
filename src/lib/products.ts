import "server-only";
import { getSupabaseClient } from "./supabase/client";
import type { CatalogInventoryItem } from "./types";

export interface Product {
  id: string; catalog_id: string; model_code: string; name_ar: string; name_en: string;
  description_ar: string; description_en: string; sale_unit: "piece" | "set" | "carton";
  pieces_per_unit: number; minimum_order: number; order_step: number;
  price_minor: number|null;
  updated_at?:string;
  images: string[]; inventory: CatalogInventoryItem[];
  status: "draft" | "published" | "archived";
}

export type ManagedProduct=Pick<Product,'id'|'catalog_id'|'model_code'|'name_ar'|'name_en'|'status'|'sale_unit'|'pieces_per_unit'|'minimum_order'|'order_step'|'images'|'price_minor'>;
export async function getManagedProducts(){
  const client=getSupabaseClient();if(!client)throw Error('Product database is not configured');
  const rows:ManagedProduct[]=[];
  for(let offset=0;;offset+=500){
    const {data,error}=await client.from('products').select('id,catalog_id,model_code,name_ar,name_en,status,sale_unit,pieces_per_unit,minimum_order,order_step,images,price_minor').order('created_at',{ascending:false}).order('id').range(offset,offset+499);
    if(error)throw Error('Unable to load product management list');
    rows.push(...(data??[]));if(!data||data.length<500)break;
  }
  return rows;
}

export async function getProductImageLinks(){
  const client=getSupabaseClient();if(!client)throw Error('Product database is not configured');
  const products:Pick<Product,'id'|'catalog_id'|'model_code'|'status'|'images'>[]=[];
  for(let offset=0;;offset+=500){
    const {data,error}=await client.from('products').select('id,catalog_id,model_code,status,images').order('id').range(offset,offset+499);
    if(error)throw Error('Unable to load model image links');
    products.push(...(data??[]));if(!data||data.length<500)break;
  }
  return products;
}

export async function getProducts(catalogId?: string, status?: Product["status"]): Promise<Product[]> {
  const client = getSupabaseClient();
  if (!client) throw new Error("Product database is not configured");
  const rows: Product[] = [];
  for (let offset = 0; ; offset += 500) {
    let query = client.from("products").select("*").order("created_at", { ascending: false }).order("id");
    if (catalogId) query = query.eq("catalog_id", catalogId);
    if (status) query = query.eq("status", status);
    const { data, error } = await query.range(offset, offset + 499);
    if (error) throw new Error("Unable to load products", { cause: error });
    const page = (data ?? []) as Product[];
    rows.push(...page);
    if (page.length < 500) return rows;
  }
}

export async function getProduct(id: string): Promise<Product | null> {
  const client = getSupabaseClient();
  if (!client) throw new Error("Product database is not configured");
  const { data, error } = await client.from("products").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error("Unable to load product", { cause: error });
  return data as Product | null;
}
