// Haakjes in elk stuk (Martijn, 15 December 2026), in the real app with mocked services on 390 and 320 px:
// Nieuw stuk opens the haakjes screen, a saved piece opens there with its saved hooks and conversations,
// a piece without hooks gets them from the regisseur without losing what Nikki entered, and pieces saved
// before the haakjes get their hooks in one round that never changes the piece itself.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {fixture,garment}=require('./admin-fixture.cjs');
const out='test-results/haakjes-elk-stuk';
const hash='a'.repeat(64), id=garment.id;
const saved=[{id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',garment_id:id,photo:hash,x:0.52,y:0.18,label:'Kraag',value:'Reverskraag',category:'constructie',origin:'mens',finding:'Brede revers.',ai_original:{naam:'Kraag',waarde:'Sjaalkraag'},position:1,part:'kraag'},
  {id:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',garment_id:id,photo:hash,x:0.54,y:0.5,label:'Knopen',value:'Hoorn',category:'hardware',origin:'ai',finding:null,ai_original:{naam:'Knopen',waarde:'Hoorn'},position:2,part:'knopen'}];
const messages=[{id:'cccccccc-cccc-4ccc-8ccc-000000000001',garment_id:id,hook_id:saved[0].id,topic:null,role:'mens',body:'Is dit een reverskraag?',model:null,position:1},
  {id:'cccccccc-cccc-4ccc-8ccc-000000000002',garment_id:id,hook_id:saved[0].id,topic:null,role:'ai',body:'Ja: de punten wijzen naar buiten.',model:'test',position:2},
  {id:'cccccccc-cccc-4ccc-8ccc-000000000003',garment_id:id,hook_id:null,topic:'gemini',role:'ai',body:'Kern uit een eerder gesprek.',model:'test',position:3}];
const png=async page=>Buffer.from(await page.evaluate(()=>{const k=document.createElement('canvas');k.width=600;k.height=800;const x=k.getContext('2d');x.fillStyle='#e8dfd2';x.fillRect(0,0,600,800);x.fillStyle='#624739';x.fillRect(150,80,300,640);return k.toDataURL('image/png').split(',')[1];}),'base64');
const calls=(state,path)=>state.requests.filter(r=>r.path===path);
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  for(const [width,height] of [[390,844],[320,568]]){
    // 1. A saved piece with hooks opens with them: no model is asked, nothing is uploaded again.
    {
      const f=await fixture(width,{hooks:saved,hookMessages:messages}),{page,state}=f;
      try{
        await page.setViewportSize({width,height});state.photoPng=await png(page);await f.login();
        assert.equal(await page.locator('#new-haakjes').count(),0,'no separate Haakjes button any more');
        assert.equal(await page.locator('#new').getAttribute('data-screen'),'haakjes');
        await page.screenshot({path:`${out}/collectie-${width}.png`});
        await page.getByRole('button',{name:'Bewerken: Leren mantel'}).click();
        await page.waitForFunction(()=>document.body.dataset.screen==='haakjes');
        const h=page.frameLocator('#haakjes');await h.locator('.dot').first().waitFor();
        assert.deepEqual(await h.locator('#hook-list .chip').evaluateAll(l=>l.map(e=>e.textContent+'/'+e.dataset.origin)),['KraagReverskraag/mens','KnopenHoorn/ai']);
        assert.equal(await h.locator('#name').textContent(),'Leren mantel');
        assert.equal(await h.locator('.pill[data-field=prijs]').getAttribute('data-state'),'mens');
        await page.screenshot({path:`${out}/bestaand-${width}.png`});
        await h.locator('#hook-list .chip >> nth=0').click();
        assert.deepEqual(await h.locator('#chat p').allTextContents(),['Is dit een reverskraag?','Ja: de punten wijzen naar buiten.']);
        await page.screenshot({path:`${out}/bestaand-haakje-${width}.png`});
        await h.locator('#done').click();
        await page.waitForTimeout(1500);assert.equal(state.regisseurCalls||0,0,'a piece with hooks is not looked at again');
        // Saving: the same piece and version, photos not uploaded again, hooks and the hidden conversation kept.
        await h.locator('#save').click();await page.waitForFunction(()=>document.body.dataset.screen==='shop');
        const b=state.savedHooks;
        assert.equal(b.p_id,id);assert.equal(b.p_version,1);assert.equal((state.uploads||[]).length,0);
        assert.equal(b.p_data.title,'Leren mantel');assert.equal(b.p_data.priceMinor,12500);assert.deepEqual(b.p_data.measurements,[54,46,62,98]);
        assert.deepEqual(b.p_data.images,[{path:garment.data.images[0].path,role:'Voorkant',main:true}]);
        assert.deepEqual(b.p_hooks.hooks.map(k=>[k.id,k.label,k.origin,k.photo]),saved.map(k=>[k.id,k.label,k.origin,k.photo]));
        assert.deepEqual(b.p_hooks.messages.map(m=>m.id).sort(),messages.map(m=>m.id).sort());
        assert.deepEqual(b.p_hooks.corrections,[]);
        assert.deepEqual(state.errors,[]);
      }finally{await f.browser.close();}
    }
    // 2. A piece without hooks: the regisseur looks at once; what Nikki entered stays hers.
    {
      const f=await fixture(width,{hooks:[],regisseur:()=>({soort:'jas',velden:{materiaal:'Suède',kleur:'Zwart',merk:'Max Mara'},haakjes:[{foto:1,x:0.5,y:0.3,naam:'Knoop',waarde:'Metaal',categorie:'hardware'}],fotos:[],waarschuwingen:[],model:'test'})}),{page,state}=f;
      try{
        await page.setViewportSize({width,height});state.photoPng=await png(page);await f.login();
        await page.getByRole('button',{name:'Bewerken: Leren mantel'}).click();
        const h=page.frameLocator('#haakjes');await h.locator('#hook-list .chip').first().waitFor();
        assert.equal(state.regisseurCalls,1);
        assert.deepEqual(await h.locator('#hook-list .chip').evaluateAll(l=>l.map(e=>e.textContent+'/'+e.dataset.origin)),['KnoopMetaal/ai']);
        assert.equal(await h.locator('.pill[data-field=materiaal] .v').textContent(),'Leer');
        assert.equal(await h.locator('.pill[data-field=kleur] .v').textContent(),'Bruin');
        assert.equal(await h.locator('.pill[data-field=merk]').getAttribute('data-state'),'ai','an empty field may be filled as a proposal');
        // An unfinished edit is not a new piece: no red card in Jouw collectie.
        await page.waitForTimeout(400);await page.evaluate(()=>window.NikkiApp.openAccount());await page.waitForTimeout(400);
        assert.equal(await page.locator('#items li[data-status=concept]').count(),0);
        assert.deepEqual(state.errors,[]);
      }finally{await f.browser.close();}
    }
  }
  // 3. Pieces saved before the haakjes get their hooks in one round, in the background, once.
  {
    const sold={...structuredClone(garment),id:'22222222-2222-4222-8222-222222222222',status:'sold',version:4};
    sold.data.images=[{path:sold.id+'/'+'b'.repeat(64)+'.jpg',role:'Voorkant',main:true}];
    const f=await fixture(390,{hooked:[],rows:[structuredClone(garment),sold],regisseur:()=>({velden:{kleur:'Rood'},haakjes:[{foto:1,x:0.5,y:0.3,naam:'Knoop',waarde:'Metaal',categorie:'hardware',onderdeel:'knopen'}],fotos:[],waarschuwingen:[],model:'test'})}),{page,state}=f;
    try{
      state.photoPng=await png(page);await f.login();
      await page.waitForFunction(()=>true);for(let i=0;i<40&&(state.aiHooks||[]).length<2;i++)await page.waitForTimeout(250);
      assert.deepEqual(state.aiHooks.map(c=>c.p_id).sort(),[garment.id,sold.id].sort());
      const one=state.aiHooks.find(c=>c.p_id===sold.id).p_hooks;
      assert.deepEqual(one.map(k=>[k.label,k.value,k.origin,k.photo,k.part]),[['Knoop','Metaal','ai','b'.repeat(64),'knopen']]);
      assert.ok(!JSON.stringify(state.aiHooks).includes('Rood'),'no fields');
      assert.equal(calls(state,'/rest/v1/rpc/save_garment_with_hooks').length+calls(state,'/rest/v1/rpc/save_garment_with_private').length,0,'the pieces themselves are not saved');
      // Once done, a refresh does not ask again.
      const before=state.regisseurCalls;await page.locator('#reload').click();await page.waitForTimeout(1500);assert.equal(state.regisseurCalls,before);
      assert.deepEqual(state.errors,[]);
    }finally{await f.browser.close();}
  }
  console.log('Haakjes in elk stuk browser checks passed.');
})().catch(error=>{console.error(error);process.exit(1);});
