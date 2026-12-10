const fs = require('node:fs');
const ts = require('typescript');
const assert = require('node:assert/strict');
const { test } = require('node:test');

function harness({ permitted=true, inventoryPermission=true }={}) {
  const writes=[];
  const mocks={
    'next/navigation':{ redirect:url=>{throw new Error(`REDIRECT:${url}`);} },
    'next/cache':{ revalidatePath:()=>{} },
    './auth':{ requirePermission:async()=>{if(!permitted)throw new Error('FORBIDDEN');return {permissions:inventoryPermission?['catalogs.inventory']:[]};} },
    './data':{ getCatalogById:async()=>({id:'catalog',slug:'test',warehouseIds:['makkah'],images:[{url:'/test.jpg'}]}) },
    './products':{getProduct:async()=>null,getProducts:async()=>[]},
    './supabase/client':{getSupabaseClient:()=>({from:()=>({insert:async row=>{writes.push(row);return {error:null};}})})},
    './uploads':{selectedFiles:()=>[],uploadFile:async()=>{throw new Error('Unexpected upload');}},
    './activity':{recordActivity:async()=>{}},
  };
  const code=ts.transpileModule(fs.readFileSync('src/lib/product-actions.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
  const mod={exports:{}};
  new Function('require','module','exports',code)(name=>{if(!mocks[name])throw Error(name);return mocks[name];},mod,mod.exports);
  const form=new FormData();
  for(const [key,value] of Object.entries({catalog_id:'catalog',model_code:'D1-16',name_ar:'حقيبة',sale_unit:'set',pieces_per_unit:'3',minimum_order:'6',order_step:'3',status:'draft',inventory:'[]'}))form.set(key,value);
  return { save:()=>mod.exports.saveProduct('ar',null,form),form,writes };
}
test('unauthorized requests cannot write products',async()=>{
  const h=harness({permitted:false});await assert.rejects(h.save(),/FORBIDDEN/);assert.equal(h.writes.length,0);
});
test('single-piece units reject a pack size greater than one',async()=>{
  const h=harness();h.form.set('sale_unit','piece');await assert.rejects(h.save(),/error=invalid/);assert.equal(h.writes.length,0);
});
test('negative inventory is rejected before writing',async()=>{
  const h=harness();h.form.set('inventory',JSON.stringify([{color:'black',quantities:{makkah:-1}}]));await assert.rejects(h.save(),/error=invalid/);assert.equal(h.writes.length,0);
});
test('publishing without verified product images and variants is rejected',async()=>{
  const h=harness();h.form.set('status','published');await assert.rejects(h.save(),/error=publish/);assert.equal(h.writes.length,0);
});
test('users without inventory permission cannot inject quantities',async()=>{
  const h=harness({inventoryPermission:false});h.form.set('inventory',JSON.stringify([{color:'black',quantities:{makkah:999}}]));await assert.rejects(h.save(),/saved=1/);assert.deepEqual(h.writes[0].inventory,[]);
});
test('wholesale unit, minimum and increment are persisted independently of stock',async()=>{
  const h=harness();await assert.rejects(h.save(),/saved=1/);assert.equal(h.writes.length,1);assert.equal(h.writes[0].pieces_per_unit,3);assert.equal(h.writes[0].minimum_order,6);assert.equal(h.writes[0].order_step,3);assert.equal(h.writes[0].status,'draft');
});
