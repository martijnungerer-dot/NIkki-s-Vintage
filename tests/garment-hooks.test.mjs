import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
// Haakjes-intake in the database: hooks, conversations and corrections are staff only, are written
// together with the garment or not at all, and saving twice never doubles anything.
const staff='11111111-1111-4111-8111-111111111111', outsider='22222222-2222-4222-8222-222222222222', id='33333333-3333-4333-8333-333333333333';
const hash=c=>c.repeat(64), path=c=>id+'/'+hash(c)+'.jpg';
const product={title:'Testjas',description:'Test',priceMinor:12550,material:'Leer',species:null,model:'Autojas',colour:'Zwart',length:'Lang',fit:'',era:'',details:[],measurements:[56,null,null,100],furClass:'Nee',images:[{path:path('a'),role:'Voorkant',main:true}]};
const internal=[{path:path('b'),role:'Label'}];
const h1='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', h2='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const uuid=n=>'cccccccc-cccc-4ccc-8ccc-'+String(n).padStart(12,'0');
const hooks=()=>({
  hooks:[{id:h1,photo:hash('a'),x:0.3,y:0.108,label:'Kraag',value:'Sjaalkraag',category:'constructie',origin:'mens',finding:'Nikki: sjaalkraag.',ai:{naam:'Bontkraag',waarde:'Nerts',x:0.3,y:0.108}},
    {id:h2,photo:hash('b'),x:1,y:0,label:'Label',value:'',category:'label',origin:'ai'}],
  messages:[{id:uuid(1),hook:h1,role:'ai',body:'Wat voor kraag is dit?',model:'claude-sonnet-5-5'},{id:uuid(2),hook:h1,role:'mens',body:'Een sjaalkraag.'},{id:uuid(3),topic:'prijs',role:'mens',body:'125,50'}],
  corrections:[{id:uuid(10),hook:h1,kind:'hernoemd',before:{naam:'Bontkraag'},after:{naam:'Kraag'}},{id:uuid(11),hook:uuid(99),kind:'verwijderd',before:{naam:'Vlek'}}],
  origins:{kleur:'ai',prijs:'mens'}});
async function database(){
  const db=new PGlite();
  await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema public,auth to anon,authenticated,service_role;
    create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text,primary key(bucket_id,name));alter table storage.objects enable row level security;
    grant usage on schema storage to anon,authenticated;grant select,insert on storage.objects to anon,authenticated;
    alter default privileges in schema public grant execute on functions to anon,authenticated,service_role;
    alter default privileges in schema public grant all on tables to anon,authenticated,service_role;`);
  const migrations=new URL('../supabase/migrations/',import.meta.url);
  for(const file of (await readdir(migrations)).filter(f=>f.endsWith('.sql')).sort())await db.exec(await readFile(new URL(file,migrations),'utf8'));
  await db.query('insert into auth.users values($1),($2)',[staff,outsider]);await db.query('insert into public.staff values($1)',[staff]);
  for(const c of ['a','b'])await db.query('insert into storage.objects(bucket_id,name) values($1,$2)',['garment-photos',path(c)]);
  const as=async(role,user,fn)=>{await db.exec('set role '+role);await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user||'']);try{return await fn();}finally{await db.exec('reset role');}};
  const save=(extra=hooks(),version=0,data=product,priv=internal)=>db.query('select public.save_garment_with_hooks($1,$2,$3,$4,$5,$6) as item',[id,data,version,JSON.stringify(priv),null,JSON.stringify(extra)]);
  const count=async table=>Number((await db.query('select count(*) as n from public.'+table)).rows[0].n);
  return {db,as,save,count};
}

test('hooks, conversations and corrections are for staff only; visitors and the catalogue never get them',async()=>{
  const {db,as,save,count}=await database();
  try{
    await as('anon',null,async()=>{
      await assert.rejects(()=>save(),/permission denied/);
      for(const t of ['garment_hooks','hook_messages','hook_corrections'])await assert.rejects(()=>db.query('select * from public.'+t),/permission denied/);
    });
    await as('authenticated',outsider,async()=>{await assert.rejects(()=>save(),/STAFF_REQUIRED/);});
    for(const fn of ['consume_regisseur(uuid)','consume_haakje(uuid)','valid_hooks(uuid,jsonb,jsonb,jsonb)'])
      assert.equal((await db.query("select has_function_privilege('authenticated','public."+fn+"','EXECUTE') as a")).rows[0].a,false,fn);
    await as('authenticated',staff,async()=>{assert.equal((await save()).rows[0].item.version,1);});
    assert.equal(await count('garment_hooks'),2);assert.equal(await count('hook_messages'),3);assert.equal(await count('hook_corrections'),2);
    const hook=(await db.query('select x,y,label,origin,finding,ai_original,position from public.garment_hooks where id=$1',[h1])).rows[0];
    assert.equal(Number(hook.x),0.3);assert.equal(Number(hook.y),0.108);assert.equal(hook.origin,'mens');assert.equal(hook.ai_original.naam,'Bontkraag');assert.equal(hook.position,1);
    assert.deepEqual((await db.query('select field_origins from public.garment_private where id=$1',[id])).rows[0].field_origins,{kleur:'ai',prijs:'mens'});
    // The public product is unchanged: no hook, conversation or origin reaches garments.data.
    const data=JSON.stringify((await db.query('select data from public.garments where id=$1',[id])).rows[0].data);
    assert.ok(!/Kraag|sjaalkraag|origin|haak|hook/i.test(data));
    await as('authenticated',outsider,async()=>{assert.equal((await db.query('select * from public.garment_hooks')).rows.length,0);assert.equal((await db.query('select * from public.hook_messages')).rows.length,0);});
    await as('authenticated',staff,async()=>{
      assert.equal((await db.query('select * from public.garment_hooks')).rows.length,2);
      // Staff read through the page but write only through the save function.
      await assert.rejects(()=>db.query("update public.garment_hooks set label='x'"),/permission denied/);
      await assert.rejects(()=>db.query('delete from public.hook_corrections'),/permission denied/);
    });
  }finally{await db.close();}
});

test('a failed save writes nothing; saving again replaces hooks and never doubles corrections',async()=>{
  const {db,as,save,count}=await database();
  try{
    await as('authenticated',staff,async()=>{
      // Rejected shapes: a point outside the photo, pixels, a photo of another garment, a message for an unknown hook, an unknown origin.
      const broken=[h=>{h.hooks[0].x=1.2;},h=>{h.hooks[0].x=412;},h=>{h.hooks[0].photo=hash('f');},h=>{h.hooks[0].label='  ';},h=>{h.hooks[1].id=h1;},h=>{h.hooks[0].origin='zeker';},
        h=>{h.messages[0].hook=uuid(77);},h=>{h.messages[2].hook=h1;},h=>{h.corrections[0].kind='gewist';},h=>{h.origins.kleur='misschien';},h=>{h.extra=1;},h=>{h.hooks=Array.from({length:41},(_,i)=>({...h.hooks[0],id:uuid(500+i)}));}];
      for(const change of broken){const h=hooks();change(h);await assert.rejects(()=>save(h),/INVALID_HOOKS/,change.toString());}
      // The hooks are fine but the product is not: nothing of either is written.
      await assert.rejects(()=>save(hooks(),0,{...product,title:''}),/INVALID_PRODUCT/);
      await assert.rejects(()=>save(hooks(),0,{...product,images:[{path:id+'/'+hash('e')+'.jpg',role:'Voorkant',main:true}]}),/INVALID_HOOKS|PHOTO_NOT_UPLOADED/);
    });
    for(const t of ['garments','garment_hooks','hook_messages','hook_corrections'])assert.equal(await count(t),0,t);
    await as('authenticated',staff,async()=>{
      await save();
      // A wrong version stops the whole save: the hooks of the first save stay as they were.
      const changed=hooks();changed.hooks=[changed.hooks[1]];changed.messages=[];
      await assert.rejects(()=>save(changed,0),/VERSION_CONFLICT/);
    });
    assert.equal(await count('garment_hooks'),2);assert.equal(await count('hook_messages'),3);
    await as('authenticated',staff,async()=>{
      // Second save: one hook removed, one correction added. Hooks are replaced; corrections only grow.
      const next=hooks();next.hooks=[next.hooks[0]];next.messages=next.messages.slice(0,2);next.corrections.push({id:uuid(12),hook:h2,kind:'verwijderd',before:{naam:'Label'}});
      assert.equal((await save(next,1)).rows[0].item.version,2);
      assert.equal((await save(next,2)).rows[0].item.version,3,'the same save again');
    });
    assert.equal(await count('garment_hooks'),1);assert.equal(await count('hook_messages'),2);assert.equal(await count('hook_corrections'),3);
    // A sold piece stays sold when its text and hooks are saved again.
    await db.query("update public.garments set status='sold' where id=$1",[id]);
    await as('authenticated',staff,async()=>{assert.equal((await save(hooks(),3)).rows[0].item.status,'sold');});
    // Removing the garment removes everything that belongs to it.
    await db.query('delete from public.garments where id=$1',[id]);
    for(const t of ['garment_hooks','hook_messages','hook_corrections'])assert.equal(await count(t),0,t);
  }finally{await db.close();}
});

test('the daily limits are per function and server only',async()=>{
  const {db,as}=await database();
  try{
    await as('authenticated',staff,async()=>{await assert.rejects(()=>db.query('select public.consume_regisseur($1)',[staff]),/permission denied/);});
    await as('service_role',null,async()=>{
      await assert.rejects(()=>db.query('select public.consume_haakje($1)',[outsider]),/STAFF_REQUIRED/);
      for(let i=0;i<100;i++)await db.query('select public.consume_regisseur($1)',[staff]);
      await assert.rejects(()=>db.query('select public.consume_regisseur($1)',[staff]),/RATE_LIMIT/);
      // The conversation limit and the photo analysis limit are separate counters.
      await db.query('select public.consume_haakje($1)',[staff]);await db.query('select public.consume_analysis($1)',[staff]);
    });
  }finally{await db.close();}
});
test('every hook keeps its part (knopen, voering, …); older hooks without a part still save, an odd part is left out',async()=>{
  const {db,as,save}=await database();
  try{
    const extra=hooks();extra.hooks[0].part='  Knopen ';extra.hooks[1].part=42;
    await as('authenticated',staff,async()=>{await save(extra);});
    const parts=Object.fromEntries((await db.query('select id,part from public.garment_hooks')).rows.map(r=>[r.id,r.part]));
    assert.equal(parts[h1],'knopen');assert.equal(parts[h2],null,'not text: no part, but the hook is kept');
    const long=hooks();long.hooks[0].part='x'.repeat(41);delete long.hooks[1].part;
    await as('authenticated',staff,async()=>{await save(long,1);});
    assert.equal((await db.query('select part from public.garment_hooks where id=$1',[h1])).rows[0].part,null);
    await assert.rejects(()=>db.query("update public.garment_hooks set part='Knopen' where id=$1",[h1]),/hook_part/);
  }finally{await db.close();}
});

// Kennisbank per onderdeel (migration 20261215130000_part_knowledge.sql, docs/SPECIALISTEN-PLAN.md PR 2).
test('the knowledge base learns only from Nikki: her hooks, her corrections and her notes, never private fields',async()=>{
  const {db,as,save,count}=await database();
  try{
    const h=hooks();
    h.hooks=[{...h.hooks[0],label:'Knopen',value:'Hoorn',part:'knopen',finding:'Koud en met nerf.',ai:{naam:'Knopen',waarde:'Plastic',x:0.3,y:0.108}},
      {id:h2,photo:hash('b'),x:0.5,y:0.5,label:'Knoop',value:'Metaal',category:'hardware',origin:'mens',part:'knopen'},
      {id:uuid(30),photo:hash('a'),x:0.6,y:0.6,label:'Knopen',value:'Onbekeken voorstel',category:'hardware',origin:'ai',part:'knopen'},
      {id:uuid(31),photo:hash('a'),x:0.7,y:0.7,label:'Voering',value:'Zijde',category:'overig',origin:'mens',part:'voering'}];
    h.messages=[];
    h.corrections=[{id:uuid(40),hook:uuid(41),kind:'verwijderd',before:{naam:'Knoop',waarde:'Messing',onderdeel:'knopen'}},{id:uuid(42),hook:uuid(43),kind:'verwijderd',before:{naam:'Vlek'}}];
    await as('authenticated',staff,async()=>{await save(h);});
    // Server only: staff and visitors cannot call the functions or write notes themselves.
    for(const role of ['anon','authenticated'])await as(role,staff,async()=>{
      await assert.rejects(()=>db.query("select public.part_knowledge(array['knopen'],null,null)"),/permission denied/);
      await assert.rejects(()=>db.query("select public.add_part_note($1,'knopen','Een notitie')",[staff]),/permission denied/);
      await assert.rejects(()=>db.query("insert into public.part_notes(part,note) values('knopen','Een notitie')"),/permission denied/);
    });
    await as('service_role',null,async()=>{
      await assert.rejects(()=>db.query("select public.add_part_note($1,'knopen','Een notitie')",[outsider]),/STAFF_REQUIRED/);
      for(const [part,note] of [['knopen','ok'],['','Een notitie'],['knopen','x'.repeat(301)]])
        await assert.rejects(()=>db.query('select public.add_part_note($1,$2,$3)',[staff,part,note]),/INVALID_NOTE/);
      await assert.rejects(()=>db.query("select public.add_part_note($1,'knopen','Een notitie','Gemini!')",[staff]),/INVALID_NOTE/);
      assert.equal((await db.query("select public.add_part_note($1,' Knopen ','Hoornknopen voelen  koud.') as n",[staff])).rows[0].n,true);
      assert.equal((await db.query("select public.add_part_note($1,'knopen','hoornknopen voelen koud.') as n",[staff])).rows[0].n,false,'the same note again is kept once');
      await db.query("select public.add_part_note($1,'voering','Zijden voering kraakt een beetje','gemini')",[staff]);
    });
    assert.equal(await count('part_notes'),2);
    const k=(await as('service_role',null,()=>db.query("select public.part_knowledge(array['knopen','knoop'],'Autojas',array['metaal']) as k"))).rows[0].k;
    assert.deepEqual(k.notities,[{onderdeel:'knopen',tekst:'Hoornknopen voelen koud.'}],'only the notes of this part');
    const rows=k.voorbeelden.map(v=>[v.naam,v.waarde??null,!!v.verwijderd]);
    assert.deepEqual(rows[0],['Knoop','Metaal',false],'the most similar first (a matching word)');
    // Saved in one transaction, so the rest have the same time.
    assert.deepEqual(rows.slice(1).sort(),[['Knoop','Messing',true],['Knopen','Hoorn',false]],'an unviewed AI proposal and other parts never count');
    const hoorn=k.voorbeelden.find(v=>v.waarde==='Hoorn');
    assert.deepEqual(hoorn.ai_voorstel,{naam:'Knopen',waarde:'Plastic'},'the proposal Nikki corrected comes along');
    assert.equal(hoorn.stuk,'Autojas');assert.equal(hoorn.bevinding,'Koud en met nerf.');
    const text=JSON.stringify(k);
    for(const bad of ['12550','priceMinor','Label','Zwart','path',hash('a'),staff])assert.ok(!text.includes(bad),bad);
    // Nothing known yet: empty lists, not an error.
    // An older hook without a part counts by its name (Codex review #87).
    await db.query("update public.garment_hooks set part=null where id=$1",[h2]);
    const old=(await as('service_role',null,()=>db.query("select public.part_knowledge(array['knopen','knoop'],null,null) as k"))).rows[0].k;
    assert.ok(old.voorbeelden.some(v=>v.naam==='Knoop'&&v.waarde==='Metaal'&&v.onderdeel==='knoop'));
    const none=(await as('service_role',null,()=>db.query("select public.part_knowledge(array['lusje'],null,null) as k"))).rows[0].k;
    assert.deepEqual(none,{voorbeelden:[],notities:[]});
    // Staff can read the notes (for a later overview); others cannot.
    await as('authenticated',staff,async()=>{assert.equal((await db.query('select * from public.part_notes')).rows.length,2);});
    await as('authenticated',outsider,async()=>{assert.equal((await db.query('select * from public.part_notes')).rows.length,0);});
    await as('anon',null,async()=>{await assert.rejects(()=>db.query('select * from public.part_notes'),/permission denied/);});
  }finally{await db.close();}
});

test('older pieces get AI hooks in one round without any change to the piece, and never on top of existing hooks',async()=>{
  const {db,as,save,count}=await database();
  try{
    const ai=(n,extra={})=>({id:uuid(200+n),photo:hash('a'),x:0.1*n,y:0.5,label:'Knoop '+n,value:'Hoorn',category:'hardware',origin:'ai',part:'Knopen',ai:{naam:'Knoop '+n,waarde:'Hoorn'},...extra});
    const add=list=>db.query('select public.add_ai_hooks($1,$2) as n',[id,JSON.stringify(list)]);
    // A piece saved before the haakjes: no hooks. Sold, to show that the status stays.
    await as('authenticated',staff,async()=>{await save({hooks:[],messages:[],corrections:[],origins:{}});});
    await db.query("update public.garments set status='sold' where id=$1",[id]);
    const before=(await db.query('select data,version,status from public.garments where id=$1',[id])).rows[0];
    await as('anon',null,async()=>{await assert.rejects(()=>add([ai(1)]),/permission denied/);});
    await as('authenticated',outsider,async()=>{await assert.rejects(()=>add([ai(1)]),/STAFF_REQUIRED/);});
    await as('authenticated',staff,async()=>{
      await assert.rejects(()=>add([ai(1,{origin:'mens'})]),/INVALID_HOOKS/,'only AI proposals');
      await assert.rejects(()=>add([ai(1,{photo:hash('c')})]),/INVALID_HOOKS/,'only photos of this piece');
      await assert.rejects(()=>db.query('select public.add_ai_hooks($1,$2)',['44444444-4444-4444-8444-444444444444','[]']),/NOT_FOUND/);
      assert.equal((await add([ai(1),ai(2,{photo:hash('b')})])).rows[0].n,2,'a photo only for checking counts too');
      assert.equal((await add([ai(3)])).rows[0].n,0,'a second round adds nothing');
    });
    assert.equal(await count('garment_hooks'),2);
    const row=(await db.query("select origin,part,position from public.garment_hooks where label='Knoop 1'")).rows[0];
    assert.deepEqual(row,{origin:'ai',part:'knopen',position:1});
    const after=(await db.query('select data,version,status from public.garments where id=$1',[id])).rows[0];
    assert.deepEqual(after,before,'the piece itself, its version and sold status are untouched');
    // Nikki's next save replaces them, as always.
    await as('authenticated',staff,async()=>{await save(hooks(),1);});
    assert.equal(await count('garment_hooks'),2);assert.equal((await db.query("select count(*) n from public.garment_hooks where label like 'Knoop%'")).rows[0].n,0);
  }finally{await db.close();}
});
