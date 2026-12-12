const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict');
const {test}=require('node:test');
function setup({login,reviewDenied=false,signupUser={id:'customer'},savedCustomer={id:'customer'},savedError=null,signupError=null}={}){
  const calls={signup:[],cookies:[],updates:[],logout:[]};
  const auth={auth:{signUp:async body=>{calls.signup.push(body);return {data:{session:null,user:signupUser},error:signupError};},signInWithPassword:async()=>login??{data:{session:null},error:{message:'invalid'}}}};
  const db={from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:savedCustomer,error:savedError})})}),update:body=>{calls.updates.push(body);return {eq:()=>({select:()=>({single:async()=>({data:{id:'customer'},error:null})})})};}})};
  const deps={
    'next/headers':{cookies:async()=>({set:(...args)=>calls.cookies.push(args),delete:name=>calls.logout.push(name)})},
    'next/navigation':{redirect:url=>{throw new Error(`REDIRECT:${url}`);}},'next/cache':{revalidatePath:()=>{}},
    './supabase/client':{getSupabaseAuthClient:()=>auth,getSupabaseClient:()=>db},'./customers':{CUSTOMER_COOKIE:'consul-customer-token'},
    './auth':{requirePermission:async()=>{if(reviewDenied)throw new Error('FORBIDDEN');return {userId:'admin'};}},'./activity':{recordActivity:async()=>{}},
  };
  const mod={exports:{}};
  new Function('require','module','exports',ts.transpileModule(fs.readFileSync('src/lib/customer-actions.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(name=>{if(!deps[name])throw Error(name);return deps[name];},mod,mod.exports);
  return {...mod.exports,calls};
}
function form(){const f=new FormData();for(const [k,v] of Object.entries({email:'buyer@example.test',password:'test-only-password',confirmation:'test-only-password',business_name:'Test business',contact_name:'Test contact',phone:'+966500000000',city:'Jeddah',previewConsent:'on'}))f.set(k,v);return f;}
test('invalid registration never reaches provider',async()=>{const s=setup(),f=form();f.set('confirmation','mismatch');await assert.rejects(s.registerCustomer('ar',f),/error=invalid/);assert.equal(s.calls.signup.length,0);});
test('registration whitelists business fields and cannot set admin role or approval',async()=>{const before=process.env.NEXT_PUBLIC_SITE_URL;process.env.NEXT_PUBLIC_SITE_URL='https://example.test';try{const s=setup(),f=form();f.set('role','owner');f.set('status','approved');await assert.rejects(s.registerCustomer('ar',f),/login\?registered=1/);const data=s.calls.signup[0].options.data;assert.equal(data.account_type,'wholesale_customer');assert.equal(data.role,undefined);assert.equal(data.status,undefined);assert.equal(s.calls.cookies.length,0);}finally{if(before===undefined)delete process.env.NEXT_PUBLIC_SITE_URL;else process.env.NEXT_PUBLIC_SITE_URL=before;}});
test('failed login never creates a session',async()=>{const s=setup();await assert.rejects(s.loginCustomer('ar',form()),/error=credentials/);assert.equal(s.calls.cookies.length,0);});
test('unconfirmed email cannot create customer session',async()=>{const s=setup({login:{data:{session:{access_token:'test',expires_in:3600},user:{id:'customer'}},error:null}});await assert.rejects(s.loginCustomer('ar',form()),/error=credentials/);assert.equal(s.calls.cookies.length,0);});
test('review requires permission before any database mutation',async()=>{const s=setup({reviewDenied:true});await assert.rejects(s.reviewCustomer('ar','00000000-0000-0000-0000-000000000000',form()),/FORBIDDEN/);assert.equal(s.calls.updates.length,0);});
test('sign out deletes only customer cookie',async()=>{const s=setup();await assert.rejects(s.logoutCustomer('en'),/en\/account\/login/);assert.deepEqual(s.calls.logout,['consul-customer-token']);});
test('invalid locale is rejected before authentication',async()=>{const s=setup();await assert.rejects(s.registerCustomer('../admin',form()),/Invalid locale/);assert.equal(s.calls.signup.length,0);});
test('provider success with no customer record must not announce success',async()=>{const before=process.env.NEXT_PUBLIC_SITE_URL;process.env.NEXT_PUBLIC_SITE_URL='https://example.test';try{const s=setup({savedCustomer:null});await assert.rejects(s.registerCustomer('ar',form()),/register\?error=account/);assert.equal(s.calls.cookies.length,0);}finally{if(before===undefined)delete process.env.NEXT_PUBLIC_SITE_URL;else process.env.NEXT_PUBLIC_SITE_URL=before;}});
test('decoy response with no auth user must not announce success',async()=>{const before=process.env.NEXT_PUBLIC_SITE_URL;process.env.NEXT_PUBLIC_SITE_URL='https://example.test';try{const s=setup({signupUser:null});await assert.rejects(s.registerCustomer('ar',form()),/register\?error=account/);}finally{if(before===undefined)delete process.env.NEXT_PUBLIC_SITE_URL;else process.env.NEXT_PUBLIC_SITE_URL=before;}});
test('persistence error must not announce success',async()=>{const before=process.env.NEXT_PUBLIC_SITE_URL;process.env.NEXT_PUBLIC_SITE_URL='https://example.test';try{const s=setup({savedError:{code:'test-db-error'}});await assert.rejects(s.registerCustomer('ar',form()),/register\?error=service/);assert.equal(s.calls.cookies.length,0);}finally{if(before===undefined)delete process.env.NEXT_PUBLIC_SITE_URL;else process.env.NEXT_PUBLIC_SITE_URL=before;}});
