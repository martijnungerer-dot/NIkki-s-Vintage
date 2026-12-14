// Haakjes-intake (docs/haakjes-intake/) in the real app with mocked services, on 390, 320 and 1000 px:
// the regisseur starts by itself after the photos, hooks are points on the photo (normalized), a tap opens
// one in the bar under the photo, a conversation only starts when asked, the draft survives a reload and
// saving sends everything in one call. The old Nieuw stuk stays available.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {fixture}=require('./admin-fixture.cjs');
const out='test-results/haakjes';
const answer={soort:'jas',model:'test-regisseur',waarschuwingen:[],twijfel:['bontsoort'],soortmelding:'cites',
  velden:{bont:'Alleen kraag of rand',materiaal:'Leer',bontsoort:'Vos',model:'Autojas',kleur:'Bruin',lengte:'Lang',titel:'Lange leren jas',beschrijving:'Een lange leren jas met knopen.',bijzonderheden:['Ceintuur']},
  haakjes:[{foto:1,x:0.5,y:0.2,naam:'Kraag',waarde:'Bont',categorie:'materiaal'},{foto:1,x:0.54,y:0.54,naam:'Knopen',waarde:'Drie stuks',categorie:'hardware'},{foto:1,x:0.3,y:0.82,naam:'Zoom',waarde:'',categorie:'constructie'},{foto:2,x:0.5,y:0.5,naam:'Label',waarde:'',categorie:'label'}],
  fotos:[{nr:1,rol:'Voorkant'},{nr:2,rol:'Label'}]};
const coat=(page,colour)=>page.evaluate(fill=>{
  const k=document.createElement('canvas');k.width=900;k.height=1200;const x=k.getContext('2d');
  x.fillStyle='#e8dfd2';x.fillRect(0,0,900,1200);x.fillStyle=fill;x.scale(2.25,2.4);
  x.fill(new Path2D('M155 65 105 100 45 285 90 305 120 220 110 460 290 460 280 220 310 305 355 285 295 100 245 65 220 110 180 110Z'));
  return k.toDataURL('image/png').split(',')[1];
},colour);
const photos=async page=>[{name:'voor.png',mimeType:'image/png',buffer:Buffer.from(await coat(page,'#624739'),'base64')},{name:'label.png',mimeType:'image/png',buffer:Buffer.from(await coat(page,'#3d4a3a'),'base64')}];
const calls=(state,path)=>state.requests.filter(r=>r.path===path);
async function open(width,height,options={}){
  const f=await fixture(width,options);await f.page.setViewportSize({width,height});await f.login();
  await f.page.locator('#new-haakjes').click();
  const h=f.page.frameLocator('#haakjes');await h.locator('#pick').waitFor();
  return {...f,h};
}
// Everything a finger must hit is at least 44 px, and no text is smaller than 16 px.
async function sizes(h,label){
  const bad=await h.locator('#app').evaluate(app=>{
    const seen=[];const visible=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden';};
    for(const e of app.querySelectorAll('button,input,select,textarea')){
      if(!visible(e)||e.classList.contains('dot'))continue;
      const r=e.getBoundingClientRect();if(r.height<43.5||r.width<43.5)seen.push('small target '+(e.id||e.className)+' '+Math.round(r.width)+'x'+Math.round(r.height));
    }
    for(const e of app.querySelectorAll('*')){
      if(!visible(e)||![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;
      if(parseFloat(getComputedStyle(e).fontSize)<16)seen.push('small text '+e.tagName+'.'+e.className);
    }
    return seen;
  });
  assert.deepEqual(bad,[],label);
}
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  for(const [width,height] of [[390,844],[320,568]]){
    const f=await open(width,height,{regisseur:()=>answer}),{page,h,state}=f;
    try{
      assert.equal(await page.locator('#new').isVisible(),false);assert.equal(await page.locator('#haakjes').isVisible(),true);
      await page.screenshot({path:`${out}/leeg-${width}.png`});await sizes(h,'empty '+width);
      await h.locator('#file').setInputFiles(await photos(page));
      // The photo is there at once; the regisseur follows by itself, without a button.
      await h.locator('#stage img').waitFor();
      await h.locator('#note[data-kind=kijkt]').waitFor();
      await h.locator('.dot').first().waitFor();
      assert.equal(state.regisseurCalls,1,'one automatic call after the last photo');
      // The feedback pencil (review kit) sits in the top left corner of the photo, clear of the field buttons.
      await page.waitForTimeout(1100);
      const pen=await page.locator('.rk-host button').first().boundingBox(),frame=await page.locator('#haakjes').boundingBox(),stageBox=await h.locator('#stage').boundingBox();
      assert.ok(pen&&Math.abs(pen.x-(stageBox.x+8))<2&&Math.abs(pen.y-(stageBox.y+8))<2,'pencil in the photo corner');
      for(const b of await h.locator('.pill').evaluateAll(l=>l.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};})))
        assert.ok(pen.x>=frame.x+b.x+b.w||pen.x+pen.width<=frame.x+b.x||pen.y>=frame.y+b.y+b.h||pen.y+pen.height<=frame.y+b.y,'the pencil covers no field button');
      const sent=calls(state,'/functions/v1/regisseur')[0].body;
      assert.equal(sent.images.length,2);assert.deepEqual(sent.sizes,[{w:768,h:1024},{w:768,h:1024}],'the smaller copies go to the regisseur');
      assert.deepEqual(sent.internal,[false,false]);assert.ok(sent.lists.kleur.includes('Zwart'));
      assert.equal(calls(state,'/functions/v1/analyse').length+calls(state,'/functions/v1/haakje').length,0,'no other model is called by itself');
      // Three proposals on the first photo: open points, exactly on their normalized place on the photo.
      assert.equal(await h.locator('.dot').count(),3);assert.equal(await h.locator('.dot[data-origin=ai]').count(),3);
      const box=async sel=>h.locator(sel).boundingBox();
      const img=await box('#photo'),dot=await box('.dot >> nth=0'),stage=await box('#stage');
      assert.ok(Math.abs(dot.x+dot.width/2-(img.x+img.width*0.5))<1.5&&Math.abs(dot.y+dot.height/2-(img.y+img.height*0.2))<1.5,'the point is at 50% / 20% of the photo');
      assert.ok(img.height>=stage.height-1||img.width>=stage.width-1,'the photo fills the stage');assert.ok(stage.height>=height*0.45,'the photo is large');
      assert.equal(await h.locator('#app').getAttribute('data-mode'),'punten');assert.equal(await h.locator('.label').count(),0,'no labels over or beside the photo on a phone');
      assert.deepEqual(await h.locator('#hook-list .chip b').allTextContents(),['Kraag','Knopen','Zoom']);
      // What the regisseur saw is filled in, the fur species too; where it doubts there is a question mark.
      assert.deepEqual(await h.locator('.pill[data-state=nodig]').evaluateAll(l=>l.map(e=>e.dataset.field)),['prijs','chest','length']);
      assert.equal(await h.locator('.pill[data-field=bontsoort]').getAttribute('data-state'),'ai');
      assert.equal(await h.locator('.pill[data-field=bontsoort]').getAttribute('data-twijfel'),'true');
      assert.equal(await h.locator('.pill[data-field=bontsoort] .twijfel').textContent(),'?');
      assert.equal(await h.locator('.pill[data-field=kleur]').getAttribute('data-twijfel'),'false');
      await h.locator('#pills').screenshot({path:`${out}/gegevens-${width}.png`});
      // A possibly protected species: a fixed text with the possible consequences, closable with a 44 px icon, blocking nothing.
      assert.equal(await h.locator('#note').getAttribute('data-kind'),'melding');assert.match(await h.locator('#note').textContent(),/1947/);
      const shut=await h.locator('#melding-weg').boundingBox();assert.ok(shut.width>=44&&shut.height>=44);
      await h.locator('#note').evaluate(e=>e.scrollIntoView({block:'center'}));await h.locator('#note').screenshot({path:`${out}/melding-${width}.png`});
      await h.locator('#melding-weg').click();assert.equal(await h.locator('#note[data-kind=melding]').count(),0);
      assert.equal(await h.locator('.pill[data-field=kleur]').getAttribute('data-state'),'ai');
      assert.equal(await h.locator('#name').textContent(),'Lange leren jas');assert.equal(await h.locator('#save').getAttribute('data-ready'),'false');
      await page.screenshot({path:`${out}/voorstel-${width}.png`,fullPage:false});await sizes(h,'proposal '+width);
      // A tap on a point opens it under the photo. Changing it makes it Nikki's, without an extra click.
      await h.locator('#stage').click({position:{x:img.x-stage.x+img.width*0.5,y:img.y-stage.y+img.height*0.2}});
      assert.equal(await h.locator('#h-naam').inputValue(),'Kraag');assert.equal(await h.locator('.dot[aria-pressed=true]').count(),1);
      await h.locator('#h-waarde').fill('Bontkraag');
      assert.equal(await h.locator('.dot >> nth=0').getAttribute('data-origin'),'mens');
      assert.equal(calls(state,'/functions/v1/haakje').length,0,'opening a hook does not start the specialist');
      // The conversation: only now the specialist is called, with a crop around the hook.
      state.talk=body=>({antwoord:'Dan noteer ik vos voor de kraag.',velden:{bontsoort:'Vos'},bevinding:'Kraag van vossenbont volgens Nikki.',waarde:'Vossenbont',model:'test-specialist'});
      await h.locator('#say').fill('Dit is vos, dat zie ik aan de lange haren.');await h.locator('#send').click();
      await h.locator('.chat .ai').waitFor();
      const talk=calls(state,'/functions/v1/haakje')[0].body;
      assert.equal(talk.onderwerp.soort,'haakje');assert.equal(talk.onderwerp.naam,'Kraag');assert.equal(talk.uitsnede.mimeType,'image/jpeg');assert.ok(talk.uitsnede.data.length>500&&talk.uitsnede.data.length<1048576);
      assert.deepEqual(talk.berichten,[{rol:'mens',tekst:'Dit is vos, dat zie ik aan de lange haren.'}]);assert.equal(talk.stuk.velden.kleur,'Bruin');assert.ok(!JSON.stringify(talk).includes('prijs'));
      assert.equal(await h.locator('.chat .gezet').textContent(),'Ingevuld: Bontsoort Vos');assert.equal(await h.locator('#h-waarde').inputValue(),'Vossenbont');
      assert.equal(await h.locator('.pill[data-field=bontsoort]').getAttribute('data-state'),'mens');
      await page.screenshot({path:`${out}/gesprek-${width}.png`});await sizes(h,'conversation '+width);
      await h.locator('#done').click();
      // A tap on the photo is a new hook of Nikki: name it and press Enter.
      await h.locator('#stage').click({position:{x:img.x-stage.x+img.width*0.8,y:img.y-stage.y+img.height*0.9}});
      await h.locator('#h-naam').fill('Monogram');await h.locator('#h-naam').press('Enter');
      assert.deepEqual(await h.locator('#hook-list .chip').evaluateAll(l=>l.map(e=>e.textContent+'/'+e.dataset.origin)),['KraagVossenbont/mens','KnopenDrie stuks/ai','Zoom/ai','Monogram/mens']);
      // A tap by mistake leaves nothing behind; a removed proposal is gone.
      await h.locator('#stage').click({position:{x:img.x-stage.x+img.width*0.1,y:img.y-stage.y+img.height*0.1}});await h.locator('#done').click();
      assert.equal(await h.locator('.dot').count(),4);
      await h.locator('#hook-list .chip >> nth=2').click();await h.locator('#h-del').click();
      assert.equal(await h.locator('.dot').count(),3);
      // The other photo is a real photo with its own hooks.
      await h.locator('.thumb >> nth=1').click();
      assert.deepEqual(await h.locator('#hook-list .chip b').allTextContents(),['Label']);assert.equal(await h.locator('.dot').count(),1);
      await h.locator('.thumb >> nth=1').click();assert.equal(await h.locator('#p-role').inputValue(),'Label');
      await h.locator('#p-internal').click();assert.equal(await h.locator('.thumb >> nth=1').getAttribute('data-internal'),'true');
      await h.locator('#done').click();await h.locator('.thumb >> nth=0').click();
      // A reload: the draft is back as it was, on this screen, and nothing is asked of a model again.
      await page.waitForTimeout(400);await page.reload();
      await page.waitForFunction(()=>document.body.dataset.screen==='haakjes');
      const h2=page.frameLocator('#haakjes');await h2.locator('.dot').first().waitFor();
      assert.deepEqual(await h2.locator('#hook-list .chip').evaluateAll(l=>l.map(e=>e.textContent+'/'+e.dataset.origin)),['KraagVossenbont/mens','KnopenDrie stuks/ai','Monogram/mens']);
      await page.waitForTimeout(1500);assert.equal(state.regisseurCalls,1);
      // In Jouw collectie the unfinished piece has its own card and opens here again.
      await page.evaluate(()=>window.NikkiApp.openAccount());
      const card=page.locator('#items li[data-status=concept]');await card.waitFor();assert.equal(await card.count(),1);
      assert.match(await card.locator('.piece-status').textContent(),/Nog 3 stappen/);
      await card.locator('.piece-open').click();await page.waitForFunction(()=>document.body.dataset.screen==='haakjes');
      // Saving while something is missing opens what is missing; no error, no extra screen.
      await h2.locator('#save').click();
      assert.equal(await h2.locator('#field-edit').getAttribute('data-field'),'prijs');
      await h2.locator('#say').fill('125,50');await h2.locator('#say').press('Enter');
      await h2.locator('.pill[data-field=chest]').click();await h2.locator('#say').fill('56');await h2.locator('#say').press('Enter');
      await h2.locator('.pill[data-field=length]').click();await h2.locator('#say').fill('100 cm');await h2.locator('#say').press('Enter');
      // A choice from the list, and a sentence that goes to the conversation because it is not a clear answer.
      await h2.locator('.pill[data-field=kleur]').click();await h2.locator('#field-edit [data-value=Donkerbruin]').click();
      assert.equal(await h2.locator('.pill[data-field=kleur]').getAttribute('data-state'),'mens');
      state.talk=body=>({antwoord:'Getailleerd dan.',velden:{pasvorm:'Getailleerd'},model:'test-specialist'});
      await h2.locator('.pill[data-field=pasvorm]').click();await h2.locator('#say').fill('hij valt strak om het middel');await h2.locator('#say').press('Enter');
      await h2.locator('.chat .ai').waitFor();
      assert.deepEqual(calls(state,'/functions/v1/haakje').at(-1).body.onderwerp,{soort:'veld',veld:'pasvorm'});assert.equal(calls(state,'/functions/v1/haakje').at(-1).body.uitsnede,null);
      await h2.locator('#done').click();
      assert.equal(await h2.locator('.pill[data-state=nodig]').count(),0);assert.equal(await h2.locator('#save').getAttribute('data-ready'),'true');
      // Scrolled down to the fields, the name and Opslaan stay in view.
      await h2.locator('.pill >> nth=-1').scrollIntoViewIfNeeded();
      {const top=await h2.locator('#save').boundingBox(),frame=await page.locator('#haakjes').boundingBox();assert.ok(top.y>=frame.y-1&&top.y<frame.y+70,'Opslaan stays at the top of the screen');}
      await page.screenshot({path:`${out}/compleet-${width}.png`});await sizes(h2,'complete '+width);
      await h2.locator('#save').click();
      await page.waitForFunction(()=>document.body.dataset.screen==='shop');
      // One call with everything; the hooks name their photo by the stored file and stay between 0 and 1.
      const saved=state.savedHooks;
      assert.equal(calls(state,'/rest/v1/rpc/save_garment_with_private').length,0);assert.equal(calls(state,'/rest/v1/rpc/save_garment_with_hooks').length,1);
      assert.deepEqual(Object.keys(saved).sort(),['p_ai','p_data','p_hooks','p_id','p_internal','p_version']);
      assert.equal(saved.p_data.title,'Lange leren jas');assert.equal(saved.p_data.priceMinor,12550);assert.deepEqual(saved.p_data.measurements,[56,null,null,100]);
      assert.equal(saved.p_data.species,'Vos');assert.equal(saved.p_data.colour,'Donkerbruin');assert.equal(saved.p_data.fit,'Getailleerd');
      assert.equal(saved.p_data.images.length,1);assert.equal(saved.p_data.images[0].main,true);assert.equal(saved.p_data.images[0].role,'Voorkant');assert.equal(saved.p_internal.length,1);
      assert.ok(!/haak|hook|herkomst|origin|bericht/i.test(JSON.stringify(saved.p_data)),'nothing of the hooks reaches the public product');
      // The photos themselves are uploaded as images (their bytes, not a description of them).
      assert.equal(state.uploads.length,2);assert.ok(state.uploads.every(u=>u.type==='image/jpeg'&&u.bytes>2000&&/\/[a-f0-9]{64}\.jpg$/.test(u.path)),JSON.stringify(state.uploads));
      const hash=p=>/\/([a-f0-9]{64})\.jpg$/.exec(p)[1];
      assert.deepEqual(saved.p_hooks.hooks.map(k=>[k.label,k.value,k.origin,k.photo]),[['Kraag','Vossenbont','mens',hash(saved.p_data.images[0].path)],['Knopen','Drie stuks','ai',hash(saved.p_data.images[0].path)],['Label','','ai',hash(saved.p_internal[0].path)],['Monogram','','mens',hash(saved.p_data.images[0].path)]]);
      assert.ok(saved.p_hooks.hooks.every(k=>k.x>=0&&k.x<=1&&k.y>=0&&k.y<=1&&!('photoIndex' in k)));
      const own=saved.p_hooks.hooks[3];assert.ok(Math.abs(own.x-0.8)<0.01&&Math.abs(own.y-0.9)<0.01,'the tap is stored as a place on the photo, not as pixels');
      assert.equal(saved.p_hooks.hooks[0].finding,'Kraag van vossenbont volgens Nikki.');assert.deepEqual(saved.p_hooks.hooks[0].ai,{naam:'Kraag',waarde:'Bont',x:0.5,y:0.2});
      assert.deepEqual(saved.p_hooks.messages.map(m=>[m.hook?'haakje':m.topic,m.role]),[['haakje','mens'],['haakje','ai'],['pasvorm','mens'],['pasvorm','ai']]);
      assert.deepEqual(saved.p_hooks.corrections.map(c=>c.kind).sort(),['bevinding','toegevoegd','veld','verwijderd','waarde']);
      assert.equal(saved.p_hooks.origins.kleur,'mens');assert.equal(saved.p_hooks.origins.materiaal,'ai');assert.equal(saved.p_hooks.origins.bontsoort,'mens');
      assert.equal(saved.p_ai.model,'test-regisseur');
      // The shown species alert is recorded with the piece, staff only: when shown, closed and saved anyway.
      assert.equal(saved.p_ai.soortmeldingen[0].soort,'cites');for(const k of ['getoond','weg','opgeslagen'])assert.equal(typeof saved.p_ai.soortmeldingen[0][k],'number',k);
      // The draft is gone from this device and the screen is empty for the next piece.
      await page.frameLocator('#haakjes').locator('#pick').waitFor({state:'attached'});
      assert.equal(await page.evaluate(()=>document.getElementById('haakjes').contentWindow.NikkiHaakjes.draftCount()),0);
      assert.deepEqual(state.errors,[]);
    }finally{await f.browser.close();}
  }
  // A wide screen: the labels stand beside the photo with a line to their point, as in the demo.
  {
    const f=await open(1000,800,{regisseur:()=>answer}),{page,h,state}=f;
    try{
      await h.locator('#file').setInputFiles(await photos(page));await h.locator('.label').first().waitFor();
      assert.equal(await h.locator('#app').getAttribute('data-mode'),'zij');assert.equal(await h.locator('.label').count(),3);assert.equal(await h.locator('#lines line').count(),3);
      const img=await h.locator('#photo').boundingBox(),labels=await h.locator('.label').evaluateAll(l=>l.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,r:r.right,b:r.bottom,side:e.dataset.side};}));
      const frame=await page.locator('#haakjes').boundingBox();
      for(const l of labels){
        assert.ok(l.side==='links'?l.r+frame.x<=img.x+1:l.x+frame.x>=img.x+img.width-1,'a label never covers the photo');
        assert.ok(l.x>=0&&l.r<=1000,'a label stays on screen');
      }
      for(const a of labels)for(const b of labels)if(a!==b&&a.side===b.side)assert.ok(a.b<=b.y+1||b.b<=a.y+1,'labels do not overlap');
      await h.locator('.label >> nth=0').click();assert.ok(await h.locator('#hook-edit').count());
      await page.screenshot({path:`${out}/breed-1000.png`});
      assert.deepEqual(state.errors,[]);
    }finally{await f.browser.close();}
  }
  // The regisseur fails: the screen keeps working by hand, and looking again is one tap.
  {
    let fail=true;
    const f=await open(390,844,{regisseur:()=>fail?{error:'MODEL_BUSY',status:503}:answer}),{page,h,state}=f;
    try{
      await h.locator('#file').setInputFiles((await photos(page)).slice(0,1));
      await h.locator('#note[data-kind=fout]').waitFor();
      assert.match(await h.locator('#note').textContent(),/te druk.*Je kunt zelf haakjes zetten/);
      const img=await h.locator('#photo').boundingBox(),stage=await h.locator('#stage').boundingBox();
      await h.locator('#stage').click({position:{x:img.x-stage.x+img.width*0.5,y:img.y-stage.y+img.height*0.5}});
      await h.locator('#h-naam').fill('Voering');await h.locator('#done').click();
      await page.screenshot({path:`${out}/fout-390.png`});
      fail=false;await h.locator('#again').click();await h.locator('.dot[data-origin=ai]').first().waitFor();
      assert.equal(await h.locator('.dot[data-origin=mens]').count(),1,'the hook of Nikki stays when the regisseur looks again');
      // Saving before the database knows hooks: a clear message and the draft stays on this device.
      state.noHooksTable=true;
      for(const [key,value] of [['bontsoort','Vos'],['prijs','90'],['chest','50'],['length','80']]){await h.locator(`.pill[data-field=${key}]`).click();await h.locator('#say').fill(value);await h.locator('#say').press('Enter');}
      await h.locator('#save').click();await h.locator('#note[data-kind=fout]').waitFor();
      assert.match(await h.locator('#note').textContent(),/niet opgeslagen: de database is nog niet bijgewerkt voor haakjes/);
      assert.equal(await page.evaluate(()=>document.body.dataset.screen),'haakjes');assert.equal(calls(state,'/rest/v1/rpc/save_garment_with_private').length,0,'never a silent save without the hooks');
      assert.equal(await page.evaluate(()=>document.getElementById('haakjes').contentWindow.NikkiHaakjes.draftCount()),1);
      // Logging out and choosing not to keep removes the draft from this device.
      await page.evaluate(()=>window.NikkiApp.clearDraft());
      assert.equal(await page.evaluate(()=>document.getElementById('haakjes').contentWindow.NikkiHaakjes.draftCount()),0);
      assert.deepEqual(state.errors,[]);
    }finally{await f.browser.close();}
  }
  console.log('Haakjes-intake browser checks passed.');
})().catch(error=>{console.error(error);process.exit(1);});
