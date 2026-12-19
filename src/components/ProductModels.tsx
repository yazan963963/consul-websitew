import type {Product} from '@/lib/products';
import {toPublicAvailability} from '@/lib/public-catalog';
import {storefrontProduct,verifiedInventory} from '@/lib/storefront-products';
import ProductPurchase from './ProductPurchase';
import ProductSectionBrowser from './ProductSectionBrowser';
import type {Locale} from '@/i18n/config';
import type {CatalogImage,Warehouse} from '@/lib/types';
import {Maximize2,Package} from 'lucide-react';
import {importedModel,catalogModelFamilies} from '@/lib/model-families';
import ModelVariantPurchase from './ModelVariantPurchase';

export default function ProductModels({products,images,warehouses,locale,catalogId}:{products:Product[];images:CatalogImage[];warehouses:Warehouse[];locale:Locale;catalogId:string}){
  const ar=locale==='ar',units=ar?{piece:'حقيبة',set:'طقم',carton:'كرتون'}:{piece:'piece',set:'set',carton:'carton'};
  const entries:Array<{product:Product;family:ReturnType<typeof catalogModelFamilies>[number]}|{image:CatalogImage}>=[];
  const rendered=new Set<string>();
  const families=catalogModelFamilies(products,catalogId);
  const add=(family:ReturnType<typeof catalogModelFamilies>[number])=>{const product=family.products.find(p=>p.catalog_id===catalogId)??family.products[0];if(!rendered.has(product.id)){entries.push({product,family});rendered.add(product.id);}};
  // Keep the original section image order. Multiple angles remain one model.
  for(const image of [...images].sort((a,b)=>a.sortOrder-b.sortOrder)){
    const matches=families.filter(f=>f.products.some(p=>p.images.includes(image.url)));
    if(matches.length){for(const family of matches)add(family);}
    else entries.push({image});
  }
  for(const family of families)add(family);
  if(!entries.length)return null;
  return <ProductSectionBrowser locale={locale} entries={entries.map(entry=>{
      if('image' in entry)return {id:'image-'+entry.image.id,search:entry.image.alt??'',available:false,preview:true,content:<article className="overflow-hidden rounded-2xl border border-(--color-line) bg-(--color-surface)"><a href={entry.image.url} target="_blank" rel="noopener noreferrer" aria-label={ar?'تكبير صورة الكتالوج':'Enlarge catalog image'} className="relative block bg-[#f5f3ef]"><img src={entry.image.url} alt={entry.image.alt||(ar?'صورة من كتالوج القسم':'Section catalog image')} width={entry.image.width} height={entry.image.height} loading="lazy" className="h-auto max-h-[75svh] w-full object-contain p-2 sm:p-4"/><span className="absolute bottom-3 end-3 rounded-full bg-white p-2 text-[#283129] shadow"><Maximize2 size={15}/></span></a><p className="p-4 text-sm text-(--color-bone)">{ar?'صورة من الكتالوج — غير متاحة للطلب حالياً':'Catalog image — not yet orderable'}</p></article>};
      const p=entry.product;
      const family=entry.family;
      if(family.model){
        const name=family.model, url=p.images.find(url=>url.trim());
        const choices=family.products.flatMap(item=>{
          const variant=storefrontProduct(item).colors.find(color=>color.available);
          return variant?[{productId:item.id,color:variant.name,label:importedModel(item)?.option??item.name_en,minimum:item.minimum_order,step:item.order_step,price:item.price_minor,unitLabel:item.inventory[0].daftra?.unit||units[item.sale_unit]}]:[];
        });
        return {id:p.id,search:family.products.map(item=>[item.model_code,item.name_ar,item.name_en].join(' ')).join(' '),available:choices.length>0,preview:false,content:<article id={'model-'+p.model_code.toLowerCase()} className="scroll-mt-36 overflow-hidden rounded-2xl border border-(--color-line) bg-(--color-surface)">
          {url&&<a href={url} target="_blank" rel="noopener noreferrer" className="block bg-[#f5f3ef]"><img src={url} alt={name} loading="lazy" className="h-auto max-h-[75svh] w-full object-contain p-2 sm:p-4"/></a>}
          <div className="p-4 sm:p-6"><h3 className="text-xl font-medium sm:text-2xl" dir="auto">{name}</h3><ModelVariantPurchase choices={choices} locale={locale}/></div>
        </article>};
      }
      const name=ar?p.name_ar:p.name_en||p.name_ar,publicProduct=storefrontProduct(p);
      const importedUnit = p.inventory.length === 1 && p.inventory[0].daftra?.locations ? p.inventory[0].daftra.unit || (ar ? 'وحدة دفترة' : 'Daftra unit') : null;
      return {id:p.id,search:[p.model_code,p.name_ar,p.name_en].join(' '),available:publicProduct.colors.some(v=>v.available),preview:false,content:<article id={'model-'+p.model_code.toLowerCase()} key={p.id} className="scroll-mt-36 overflow-hidden rounded-2xl border border-(--color-line) bg-(--color-surface)">
        <div className="space-y-px border-b border-(--color-line) bg-(--color-line)">{p.images.map((url,i)=><a key={url} href={url} target="_blank" rel="noopener noreferrer" aria-label={(ar?'تكبير صورة ':'Enlarge ')+name+' '+(i+1)} className="relative block bg-[#f5f3ef]"><img src={url} alt={name+' '+(i+1)} loading="lazy" className="h-auto max-h-[75svh] w-full object-contain p-2 sm:p-4"/><span className="absolute bottom-3 end-3 rounded-full bg-white p-2 text-[#283129] shadow"><Maximize2 size={15}/></span></a>)}</div>
        <div className="p-4 sm:p-6"><div className="mb-3 flex flex-wrap items-center justify-between gap-3"><span className="rounded-md border border-(--color-gold)/30 px-3 py-1.5 font-mono text-xs text-(--color-gold)">{p.model_code}</span><span className="text-[10px] uppercase tracking-[.15em] text-(--color-smoke)">CONSUL / WHOLESALE</span></div><h3 className="text-xl font-medium sm:text-2xl">{name}</h3><p className="mt-3 flex items-center gap-2 text-xs text-(--color-bone)"><Package size={14}/>{ar?'وحدة البيع: ':'Selling unit: '}{importedUnit ?? `${units[p.sale_unit]} · ${p.pieces_per_unit} ${ar?'قطع':'pieces'}`}</p>
          <ProductPurchase product={publicProduct} inventory={toPublicAvailability(verifiedInventory(p),warehouses.map(w=>w.id))} warehouses={warehouses} locale={locale}/>
          {(ar?p.description_ar:p.description_en)&&<details className="mt-5 border-t border-(--color-line) pt-4"><summary className="cursor-pointer text-xs text-(--color-bone)">{ar?'تفاصيل الموديل':'Model details'}</summary><p className="mt-3 whitespace-pre-line text-sm leading-7 text-(--color-bone)">{ar?p.description_ar:p.description_en}</p></details>}
        </div>
      </article>};
    })}/>;
}
