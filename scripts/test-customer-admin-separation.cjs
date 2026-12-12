const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict');
const {test}=require('node:test');
function auth({customer=null,error=null,profile={role:'viewer',active:true}}={}){
  const mod={exports:{}},calls=[];
  const db={auth:{getUser:async()=>({data:{user:{id:'test-user',email:'test@example.test'}},error:null})},from:table=>{calls.push(table);return {select:()=>({eq:()=>({maybeSingle:async()=>table==='wholesale_customers'?{data:customer,error}:{data:profile,error:null}})})};}};
  const deps={'react':{cache:fn=>fn},'server-only':{},'next/headers':{cookies:async()=>({get:()=>({value:'test-token'})})},'next/navigation':{},'./supabase/client':{getSupabaseClient:()=>db},'./permissions':{effectivePermissions:()=>['dashboard.view']}};
  new Function('require','module','exports',ts.transpileModule(fs.readFileSync('src/lib/auth.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(name=>deps[name],mod,mod.exports);
  return {...mod.exports,calls};
}
test('customer cannot become staff even if a legacy profile exists',async()=>{const s=auth({customer:{id:'test-user'}});assert.equal(await s.getAdminAccess(),null);assert.deepEqual(s.calls,['wholesale_customers','profiles']);});
test('customer lookup failures fail closed',async()=>{const s=auth({error:{message:'unavailable'}});assert.equal(await s.getAdminAccess(),null);});
test('existing staff still resolves after customer separation check',async()=>{const s=auth();assert.equal((await s.getAdminAccess()).role,'viewer');});
test('absence of a staff profile does not grant viewer access',async()=>{const s=auth({profile:null});assert.equal(await s.getAdminAccess(),null);});
