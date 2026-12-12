// Store money as integer halalas. Empty prices mean unpriced, never free.
export const CURRENCY='SAR';
export function parseUnitPrice(value:string):number|null{
  const text=value.trim();if(!text)return null;
  if(!/^\d{1,6}(\.\d{1,2})?$/.test(text))throw Error('Invalid price');
  const [whole,fraction='']=text.split('.');
  const minor=Number(whole)*100+Number(fraction.padEnd(2,'0'));
  if(!Number.isSafeInteger(minor)||minor<1||minor>10000000)throw Error('Invalid price');
  return minor;
}
export function priceInput(minor:number|null|undefined){return minor==null?'':(minor/100).toFixed(2);}
export function formatMoney(minor:number,locale:string){return new Intl.NumberFormat(locale==='ar'?'ar-SA':'en-SA',{style:'currency',currency:CURRENCY}).format(minor/100);}
