import 'server-only';
import {getSupabaseClient} from './supabase/client';
import {getCatalogs,getCategories} from './data';

// The overview needs counts and four covers, not image URLs or inventory JSON.
// Do not cache this across requests: administrative changes must appear at once.
export async function getDashboardData(){
  const db=getSupabaseClient();
  if(!db){
    const [catalogs,categories]=await Promise.all([getCatalogs(),getCategories()]);
    return {catalogs:catalogs.map(c=>({...c,imageCount:c.images.length})),categories};
  }
  const [result,categories]=await Promise.all([
    db.from('catalogs').select('id,slug,name_ar,name_en,category_id,cover_url,product_count,updated_at,sort_order,catalog_images(count)').order('sort_order'),
    getCategories(),
  ]);
  if(result.error)throw new Error('Dashboard summary temporarily unavailable');
  const names=new Map(categories.map(c=>[c.id,c.slug]));
  return {categories,catalogs:(result.data??[]).map(c=>({
    id:c.id,slug:c.slug,nameAr:c.name_ar,nameEn:c.name_en,
    category:names.get(c.category_id)??'',coverUrl:c.cover_url??'/brand/consul-logo-transparent.png',
    productCount:c.product_count??0,updatedAt:c.updated_at,imageCount:c.catalog_images?.[0]?.count??0,
  }))};
}
