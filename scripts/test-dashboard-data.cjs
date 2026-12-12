const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict');
const {test}=require('node:test');
function setup({error=null}={}){
  const calls=[],mod={exports:{}};
  const db={from:table=>{calls.push(table);return {select:columns=>{calls.push(columns);return {order:async()=>({data:[{id:'1',slug:'sample',name_ar:'مثال',name_en:'Sample',category_id:'cat',cover_url:'/sample.jpeg',product_count:5,updated_at:'2026-12-12',catalog_images:[{count:7}]}],error})};}};}};
  const deps={'server-only':{},'./supabase/client':{getSupabaseClient:()=>db},'./data':{getCategories:async()=>[{id:'cat',slug:'travel'}],getCatalogs:()=>{throw Error('Full catalogs must not be loaded');}}};
  new Function('require','module','exports',ts.transpileModule(fs.readFileSync('src/lib/dashboard-data.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(name=>deps[name],mod,mod.exports);
  return {...mod.exports,calls};
}
test('dashboard loads summary counts without inventory or image URL collections',async()=>{const s=setup(),r=await s.getDashboardData();assert.equal(r.catalogs[0].imageCount,7);assert.equal(r.catalogs[0].category,'travel');assert.equal(r.catalogs[0].productCount,5);assert(!s.calls[1].includes('*'));assert(!s.calls[1].includes('colors'));assert.equal(r.catalogs[0].inventory,undefined);assert.equal(r.catalogs[0].images,undefined);assert.deepEqual(s.calls.slice(0,1),['catalogs']);});
test('summary read failures do not silently show false statistics',async()=>{const s=setup({error:{message:'unavailable'}});await assert.rejects(s.getDashboardData(),/temporarily unavailable/);});
