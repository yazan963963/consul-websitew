'use server';
import {revalidatePath} from 'next/cache';
import {requirePermission} from './auth';
import {getProduct} from './products';
import {getCatalogById} from './data';
import {getSupabaseClient} from './supabase/client';
import {parseUnitPrice} from './money';
import {recordActivity} from './activity';
export interface QuickProductState {error?:string;success?:string}
export async function quickUpdateProduct(locale:string,id:string,_state:QuickProductState,form:FormData):Promise<QuickProductState>{
  if(!['ar','en'].includes(locale)||!/^[0-9a-f-]{36}$/i.test(id))return {error:'Invalid request'};
  await requirePermission(locale,'catalogs.edit');
  const ar=locale==='ar',current=await getProduct(id);
  if(!current)return {error:ar?'الموديل لم يعد موجوداً.':'This model no longer exists.'};
  let price:number|null;
  try{price=parseUnitPrice(String(form.get('unit_price')??''));}catch{return {error:ar?'السعر من 0.01 إلى 100000 ريال أو فارغ، وبحد أقصى منزلتان عشريتان.':'Enter SAR 0.01–100000, at most two decimals, or leave blank.'};}
  const status=String(form.get('status')??'');
  if(!['draft','published','archived'].includes(status))return {error:ar?'اختر حالة صحيحة.':'Choose a valid status.'};
  if(status==='published'&&(!current.images.length||!current.inventory.length||current.inventory.some(item=>!item.color.trim()||!item.sku.trim())))return {error:ar?'النشر يحتاج صورة وألواناً مع SKU لكل لون. افتح التعديل الكامل لإكمال البيانات.':'Publishing requires an image, colors and a SKU per color. Complete the full editor first.'};
  if(String(form.get('expected_status'))!==current.status||String(form.get('expected_price'))!==String(current.price_minor??''))return {error:ar?'تغيّر هذا الموديل أثناء التعديل. حدّث القائمة قبل الحفظ.':'This model changed. Refresh the list before saving.'};
  const db=getSupabaseClient();if(!db)return {error:ar?'خدمة المنتجات غير متاحة.':'Product service unavailable.'};
  let query=db.from('products').update({price_minor:price,status,updated_at:new Date().toISOString()}).eq('id',id).eq('status',current.status);
  if(current.updated_at)query=query.eq('updated_at',current.updated_at);
  query=current.price_minor==null?query.is('price_minor',null):query.eq('price_minor',current.price_minor);
  const {data,error}=await query.select('id').maybeSingle();
  if(error||!data)return {error:ar?'تعذّر الحفظ أو تغيّر الموديل. حدّث القائمة.':'Unable to save, or the model changed. Refresh the list.'};
  await recordActivity('product.quick_updated','product',id);
  const catalog=await getCatalogById(current.catalog_id);
  revalidatePath('/'+locale+'/admin/products');revalidatePath('/'+locale+'/admin/products/link-images');
  revalidatePath('/'+locale+'/cart');revalidatePath('/'+locale+'/checkout');
  if(catalog)revalidatePath('/'+locale+'/catalog/'+catalog.slug);
  return {success:ar?'تم حفظ السعر والحالة.':'Price and status saved.'};
}
