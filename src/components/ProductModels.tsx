import type {Product} from '@/lib/products';
import {toPublicAvailability} from '@/lib/public-catalog';
import {storefrontProduct} from '@/lib/storefront-products';
import ProductPurchase from './ProductPurchase';
import type {Locale} from '@/i18n/config';
import type {CatalogImage,Warehouse} from '@/lib/types';
import {Maximize2,Package} from 'lucide-react';

export default function ProductModels({products,images,warehouses,locale}:{products:Product[];images:CatalogImage[];warehouses:Warehouse[];locale:Locale}){
  const ar=locale==='ar',units=ar?{piece:'حقيبة',set:'طقم',carton:'كرتون'}:{piece:'piece',set:'set',carton:'carton'};
  const entries:Array<{product:Product}|{image:CatalogImage}>=[];
  const rendered=new Set<string>();
  // Keep the original section image order. Multiple angles remain one model.
  for(const image of [...images].sort((a,b)=>a.sortOrder-b.sortOrder)){
    const matches=products.filter(p=>p.images.includes(image.url));
    if(matches.length){for(const product of matches)if(!rendered.has(product.id)){entries.push({product});rendered.add(product.id);}}
    else entries.push({image});
  }
  for(const product of products)if(!rendered.has(product.id)){entries.push({product});rendered.add(product.id);}
  if(!entries.length)return null;
  return <section id="models" className="mx-auto mt-8 max-w-3xl space-y-7 scroll-mt-36">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--color-line) pb-4"><h2 className="text-xl font-medium">{ar?'منتجات القسم':'Section products'}</h2><p className="text-xs text-(--color-bone)">{ar?'تصفّح بالنزول واختر كمية كل لون':'Scroll down and choose each color’s quantity'}</p></div>
    {entries.map(entry=>{
      if('image' in entry)return <article key={'image-'+entry.image.id} className="overflow-hidden rounded-2xl border border-(--color-line) bg-(--color-surface)"><a href={entry.image.url} target="_blank" rel="noopener noreferrer" aria-label={ar?'تكبير صورة الكتالوج':'Enlarge catalog image'} className="relative block bg-[#f5f3ef]"><img src={entry.image.url} alt={entry.image.alt||(ar?'صورة من كتالوج القسم':'Section catalog image')} width={entry.image.width} height={entry.image.height} loading="lazy" className="h-auto max-h-[75svh] w-full object-contain p-2 sm:p-4"/><span className="absolute bottom-3 end-3 rounded-full bg-white p-2 text-[#283129] shadow"><Maximize2 size={15}/></span></a><div className="p-5 text-center"><p className="text-sm text-(--color-bone)">{ar?'صورة كتالوج — للعرض':'Catalog image — display only'}</p><p className="mt-2 text-xs leading-6 text-(--color-smoke)">{ar?'خيارات الطلب تظهر بعد ربط الصورة بموديل وألوانه من الإدارة.':'Ordering options appear after this image is linked to a model and its colors by administration.'}</p></div></article>;
      const p=entry.product,name=ar?p.name_ar:p.name_en||p.name_ar;
      return <article id={'model-'+p.model_code.toLowerCase()} key={p.id} className="scroll-mt-36 overflow-hidden rounded-2xl border border-(--color-line) bg-(--color-surface)">
        <div className="space-y-px border-b border-(--color-line) bg-(--color-line)">{p.images.map((url,i)=><a key={url} href={url} target="_blank" rel="noopener noreferrer" aria-label={(ar?'تكبير صورة ':'Enlarge ')+name+' '+(i+1)} className="relative block bg-[#f5f3ef]"><img src={url} alt={name+' '+(i+1)} loading="lazy" className="h-auto max-h-[75svh] w-full object-contain p-2 sm:p-4"/><span className="absolute bottom-3 end-3 rounded-full bg-white p-2 text-[#283129] shadow"><Maximize2 size={15}/></span></a>)}</div>
        <div className="p-4 sm:p-6"><div className="mb-3 flex flex-wrap items-center justify-between gap-3"><span className="rounded-md border border-(--color-gold)/30 px-3 py-1.5 font-mono text-xs text-(--color-gold)">{p.model_code}</span><span className="text-[10px] uppercase tracking-[.15em] text-(--color-smoke)">CONSUL / WHOLESALE</span></div><h3 className="text-xl font-medium sm:text-2xl">{name}</h3><p className="mt-3 flex items-center gap-2 text-xs text-(--color-bone)"><Package size={14}/>{ar?'وحدة البيع: ':'Selling unit: '}{units[p.sale_unit]} · {p.pieces_per_unit} {ar?'قطع':'pieces'}</p>
          <ProductPurchase product={storefrontProduct(p)} inventory={toPublicAvailability(p.inventory,warehouses.map(w=>w.id))} warehouses={warehouses} locale={locale}/>
          {(ar?p.description_ar:p.description_en)&&<details className="mt-5 border-t border-(--color-line) pt-4"><summary className="cursor-pointer text-xs text-(--color-bone)">{ar?'تفاصيل الموديل':'Model details'}</summary><p className="mt-3 whitespace-pre-line text-sm leading-7 text-(--color-bone)">{ar?p.description_ar:p.description_en}</p></details>}
        </div>
      </article>;
    })}
  </section>;
}
