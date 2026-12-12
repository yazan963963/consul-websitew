export interface CartLine { productId:string; color:string; quantity:number }
export interface CartProduct {
  id:string; model:string; nameAr:string; nameEn:string; image:string;
  unit:'piece'|'set'|'carton'; minimum:number; step:number;
  unitPriceMinor:number|null;
  colors:Array<{name:string;available:boolean}>;
}
export const CART_KEY='consul-wholesale-cart-v1';
export function validQuantity(quantity:number,minimum:number,step:number) {
  return Number.isSafeInteger(quantity)&&quantity>=minimum&&quantity<=1000000&&(quantity-minimum)%step===0;
}
export function productSelection(product:CartProduct,quantities:Record<string,string>):CartLine[]{
  const lines=Object.entries(quantities).map(([color,value])=>{
    if(!product.colors.some(c=>c.name===color&&c.available))throw new Error('unavailable');
    const quantity=value.trim()===''?NaN:Number(value);
    if(!validQuantity(quantity,product.minimum,product.step))throw new Error('quantity');
    return {productId:product.id,color,quantity};
  });
  if(!lines.length)throw new Error('empty');
  return lines;
}
// Replace only selected variants, retaining the other colors already in the cart.
export function mergeCartLines(existing:CartLine[],selection:CartLine[]):CartLine[]{
  const replacements=new Set(selection.map(l=>JSON.stringify([l.productId,l.color])));
  const lines=[...existing.filter(l=>!replacements.has(JSON.stringify([l.productId,l.color]))),...selection];
  if(lines.length>100)throw new Error('capacity');
  return lines;
}
export function parseCart(raw:string|null):CartLine[] {
  try {
    const value=JSON.parse(raw??'[]');
    if(!Array.isArray(value))return [];
    const keys=new Set<string>();
    return value.filter(item=>{
      if(!item||typeof item.productId!=='string'||typeof item.color!=='string'||!Number.isSafeInteger(item.quantity)||item.quantity<1||item.quantity>1000000)return false;
      const key=JSON.stringify([item.productId,item.color]);if(keys.has(key))return false;keys.add(key);return true;
    }).slice(0,100).map(item=>({productId:item.productId,color:item.color,quantity:item.quantity}));
  } catch {return [];}
}
export function readCart(){return parseCart(window.localStorage.getItem(CART_KEY));}
export function writeCart(lines:CartLine[]){window.localStorage.setItem(CART_KEY,JSON.stringify(lines));window.dispatchEvent(new Event('consul-cart-updated'));}
