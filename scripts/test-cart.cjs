const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict');
const {test}=require('node:test');
const mod={exports:{}};
new Function('module','exports',ts.transpileModule(fs.readFileSync('src/lib/cart.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(mod,mod.exports);
const {parseCart,validQuantity}=mod.exports;
test('broken storage never prevents opening the cart',()=>{assert.deepEqual(parseCart('broken'),[]);assert.deepEqual(parseCart('{}'),[]);assert.deepEqual(parseCart(null),[]);});
test('cart rejects negative, fractional and excessive quantities',()=>{assert.deepEqual(parseCart(JSON.stringify([-1,1.2,1000001].map(quantity=>({productId:'p',color:'black',quantity})))),[]);});
test('cart only retains order selection fields and deduplicates lines',()=>{const item={productId:'p',color:'black',quantity:2,price:0,stock:999};assert.deepEqual(parseCart(JSON.stringify([item,item])),[{productId:'p',color:'black',quantity:2}]);});
test('wholesale quantities follow minimum plus increments',()=>{assert(validQuantity(6,6,3));assert(validQuantity(9,6,3));assert(!validQuantity(7,6,3));assert(!validQuantity(3,6,3));assert(!validQuantity(NaN,1,1));});
