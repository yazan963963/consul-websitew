// Explicit trial fixture. Never overwrites an existing product or catalog stock.
import { createClient } from '@supabase/supabase-js';
const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}});
async function check(result){if(result.error)throw result.error;return result.data;}
const existing=await check(await db.from('products').select('id,status').eq('model_code','GS-258').maybeSingle());
if(existing){console.log(JSON.stringify({existing:true,...existing}));process.exit(0);}
const catalog=await check(await db.from('catalogs').select('id').eq('slug','makkah-absfiber-3-pcs-4-sw').single());
const links=await check(await db.from('catalog_warehouses').select('warehouse_id').eq('catalog_id',catalog.id));
if(links.length!==1)throw Error('Expected one warehouse for this trial fixture');
const warehouseId=links[0].warehouse_id;
// Color names and specifications transcribed from the existing GS-258 image.
// SKUs are provisional internal identifiers; barcodes await verified source data.
const colors=[['أزرق ثلجي','SNOW-BLUE',24],['عنابي','BURGUNDY',0],['كحلي','NAVY',3],['بيج ذهبي','BEIGE-GOLD',18],['روز غولد','ROSE-GOLD',12],['أخضر داكن','DARK-GREEN',0],['فضي أبيض','SILVER-WHITE',8],['أسود','BLACK',16]];
const row={
  catalog_id:catalog.id,model_code:'GS-258',name_ar:'طقم حقائب سفر GS-258 — فايبر ABS، 3 قطع',
  name_en:'GS-258 ABS Luggage Set — 3 Pieces',
  description_ar:'طقم حقائب سفر من خامة ABS، بمقاسات 20 و24 و28 بوصة. مزود ببطانة 210D، وقفل TSA رقمي وعجلات دوارة 360 درجة، وفق صورة الكتالوج الأصلية.\nنموذج لتجربة العرض: بيانات التوفر تجريبية وتحتاج تأكيد الشركة قبل استقبال الطلبات.',
  description_en:'ABS luggage set in 20, 24 and 28 inch sizes. Includes 210D lining, a TSA number lock and 360-degree wheels, as shown in the original catalog.\nDisplay trial: availability is demonstration data and must be verified before taking orders.',
  sale_unit:'set',pieces_per_unit:3,minimum_order:1,order_step:1,
  images:['/imported-catalogs/makkah/absfiber-3-pcs-4-sw/page-01.jpeg'],
  inventory:colors.map(([color,code,quantity])=>({color,sku:`GS-258-${code}`,barcode:'',quantities:{[warehouseId]:quantity}})),
  status:'draft',
};
const saved=await check(await db.from('products').insert(row).select('id,model_code,status').single());
const readback=await check(await db.from('products').select('*').eq('id',saved.id).single());
if(readback.inventory.length!==8||readback.pieces_per_unit!==3||readback.images[0]!==row.images[0])throw Error('Draft readback failed; not publishing');
const published=await check(await db.from('products').update({status:'published',updated_at:new Date().toISOString()}).eq('id',saved.id).select('id,model_code,status').single());
console.log(JSON.stringify({saved:published,verifiedColors:readback.inventory.length,unit:'set',pieces:3}));
