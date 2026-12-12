import type {CartProduct} from './cart';

const PALETTE=['أسود','كحلي','أزرق ثلجي','بيج ذهبي','روز غولد','فضي أبيض','أخضر داكن','عنابي'];

// Stable pseudo-random presentation only. Never writes products or inventory.
export function demoColorProduct(imageKey:string):CartProduct{
  let seed=2166136261;
  for(const char of imageKey)seed=Math.imul(seed^char.charCodeAt(0),16777619)>>>0;
  const colors=[...PALETTE];
  for(let i=colors.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(i+1);[colors[i],colors[j]]=[colors[j],colors[i]];}
  return {id:'preview-'+imageKey,model:'PREVIEW',nameAr:'ألوان تجريبية',nameEn:'Demo colors',image:'',unit:'piece',minimum:1,step:1,unitPriceMinor:null,colors:colors.slice(0,4+(seed%3)).map(name=>({name,available:true}))};
}
