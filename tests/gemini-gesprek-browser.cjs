// Nikki's own conversation with Gemini on the haakjes screen (docs/haakjes-intake/GEMINI-GESPREK.md), in the
// real app with mocked services, on 390 and 320 px: one button beside the photos, a share link is read by the
// server (function gesprek), pasted text stays on this device, the regisseur looks again with the conversation,
// each field it helped gets one sentence of explanation, and only the gist is saved, as AI messages.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {fixture}=require('./admin-fixture.cjs');
const out='test-results/gemini-gesprek';
const base={soort:'jas',model:'test-regisseur',waarschuwingen:[],twijfel:[],soortmelding:'geen',
  velden:{bont:'Ja',materiaal:'Bont',model:'Sjaalkraag',kleur:'Bruin',lengte:'Knielang',titel:'Knielange bontjas',beschrijving:'Een bontjas.'},
  haakjes:[{foto:1,x:0.5,y:0.2,naam:'Kraag',waarde:'Bont',categorie:'materiaal'}],fotos:[{nr:1,rol:'Voorkant'}]};
const withChat={...base,twijfel:['bontsoort'],velden:{...base.velden,bontsoort:'Nerts',periode:'Jaren 60'},
  uit_gesprek:[{veld:'bontsoort',uitleg:'Gemini wees op korte, glanzende dekharen met dichte onderwol; dat past bij nerts.'},{veld:'periode',uitleg:'De brede sjaalkraag en het label passen bij de jaren 60.'}],
  gesprek_kern:['Waarschijnlijk nerts: korte glanzende dekharen, dichte onderwol.','Sjaalkraag, typisch jaren 60.'],
  haakjes:[{foto:1,x:0.5,y:0.2,naam:'Kraag',waarde:'Nerts, sjaalkraag',categorie:'materiaal',uit_gesprek:'Gemini noemt het een sjaalkraag van nerts, herkenbaar aan de brede ronde vorm.',fragment:'Gemini: De kraag is een brede sjaalkraag van nerts.'}]};
const talkFor=state=>body=>{state.talkBodies=(state.talkBodies||[]).concat([body]);return {antwoord:'Ik zie ook een sjaalkraag.',velden:{},model:'test-specialist'};};
const link='https://gemini.google.com/share/0a1b2c3d4e5f';
const chatText='Nikki: Wat voor bont is dit?\nGemini: Korte, glanzende dekharen en een dichte onderwol wijzen op nerts.';
const coat=page=>page.evaluate(()=>{
  const k=document.createElement('canvas');k.width=900;k.height=1200;const x=k.getContext('2d');
  x.fillStyle='#e8dfd2';x.fillRect(0,0,900,1200);x.fillStyle='#624739';x.scale(2.25,2.4);
  x.fill(new Path2D('M155 65 105 100 45 285 90 305 120 220 110 460 290 460 280 220 310 305 355 285 295 100 245 65 220 110 180 110Z'));
  return k.toDataURL('image/png').split(',')[1];
});
const calls=(state,path)=>state.requests.filter(r=>r.path===path);
async function sizes(h,label){
  const bad=await h.locator('#app').evaluate(app=>{
    const seen=[];const visible=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden';};
    for(const e of app.querySelectorAll('button,input,select,textarea')){if(!visible(e)||e.classList.contains('dot'))continue;const r=e.getBoundingClientRect();if(r.height<43.5||r.width<43.5)seen.push('small target '+(e.id||e.className));}
    for(const e of app.querySelectorAll('*')){if(!visible(e)||![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;if(parseFloat(getComputedStyle(e).fontSize)<16)seen.push('small text '+e.tagName+'.'+e.className);}
    return seen;
  });
  assert.deepEqual(bad,[],label);
}
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  for(const [width,height] of [[390,844],[320,568]]){
    let shareOk=true;
    const f=await fixture(width,{regisseur:body=>body.gesprek?withChat:base,share:body=>shareOk?{tekst:chatText}:{error:'NOT_A_CHAT',status:422}});
    const {page,state}=f;
    try{
      await page.setViewportSize({width,height});await f.login();
      await page.locator('#new').click();
      const h=page.frameLocator('#haakjes');await h.locator('#pick').waitFor();
      await h.locator('#file').setInputFiles([{name:'voor.png',mimeType:'image/png',buffer:Buffer.from(await coat(page),'base64')}]);
      await h.locator('.dot').first().waitFor();
      assert.equal(calls(state,'/functions/v1/regisseur').length,1);
      assert.equal(calls(state,'/functions/v1/regisseur')[0].body.gesprek,undefined,'without a conversation nothing extra is sent');
      // One button beside the photos, an icon without words.
      const button=h.locator('#gesprek');
      assert.equal(await button.getAttribute('aria-label'),'Gesprek met Gemini toevoegen');assert.equal((await button.textContent()).trim(),'');
      await page.screenshot({path:`${out}/knop-${width}.png`});
      await button.click();await h.locator('#g-tekst').waitFor();
      await sizes(h,'editor '+width);
      await page.screenshot({path:`${out}/leeg-vak-${width}.png`});
      // A link that cannot be read: a clear message, the link stays, no regisseur call.
      shareOk=false;await h.locator('#g-tekst').fill(link);await h.locator('#done').click();
      await h.locator('#chat-edit .error').waitFor();
      assert.match(await h.locator('#chat-edit .error').textContent(),/kon ik niet lezen.*plakken/);
      assert.equal(await h.locator('#g-tekst').inputValue(),link);assert.equal(calls(state,'/functions/v1/regisseur').length,1);
      // A share link is read by the server; then the regisseur looks again with the conversation.
      shareOk=true;await h.locator('#done').click();
      await h.locator('#chat-edit').waitFor({state:'detached'});
      assert.deepEqual(calls(state,'/functions/v1/gesprek').map(c=>c.body),[{link},{link}]);
      await page.waitForFunction(()=>true);await h.locator('#note[data-kind=kijkt]').waitFor({state:'detached'});
      await h.locator('.pill[data-field=bontsoort]').waitFor();
      const sent=calls(state,'/functions/v1/regisseur');assert.equal(sent.length,2,'one more look, with the conversation');
      assert.deepEqual(sent[1].body.gesprek,{tekst:chatText});
      // What came from the conversation is still a proposal of the AI, with doubt where it doubts.
      assert.equal(await h.locator('.pill[data-field=bontsoort]').getAttribute('data-state'),'ai');
      assert.equal(await h.locator('.pill[data-field=bontsoort]').getAttribute('data-twijfel'),'true');
      assert.equal(await h.locator('#gesprek').getAttribute('data-has'),'true');
      // The field shows in one sentence why, so Nikki learns from it.
      await h.locator('.pill[data-field=bontsoort]').click();
      assert.match(await h.locator('#chat .ai').first().textContent(),/^Uit je Gemini-gesprek: .*nerts/);
      await page.screenshot({path:`${out}/uitleg-${width}.png`});
      await h.locator('#done').click();
      // The hook shows what the conversation said about that part, and the specialist gets that piece of it.
      await h.locator('#hook-list .chip').first().click();
      assert.equal(await h.locator('#h-gesprek').textContent(),'Uit je Gemini-gesprek: '+withChat.haakjes[0].uit_gesprek);
      await page.screenshot({path:`${out}/haakje-${width}.png`});await sizes(h,'hook with conversation '+width);
      state.talk=talkFor(state);await h.locator('#h-ask').click();await h.locator('#chat .ai').waitFor();
      assert.equal(state.talkBodies.at(-1).gesprek,withChat.haakjes[0].fragment);
      await h.locator('#done').click();
      // The editor shows the link and what was taken from it.
      await h.locator('#gesprek').click();
      assert.equal(await h.locator('#g-tekst').inputValue(),link);
      assert.deepEqual(await h.locator('#g-kern li').allTextContents(),withChat.gesprek_kern);
      await sizes(h,'editor with gist '+width);
      await page.screenshot({path:`${out}/kern-${width}.png`});
      await h.locator('#done').click();
      // Pasted text works without the server reading anything.
      const reads=calls(state,'/functions/v1/gesprek').length;
      await h.locator('#gesprek').click();await h.locator('#g-tekst').fill('Gemini: dit is waarschijnlijk vos, € 300 waard.');await h.locator('#done').click();
      await page.waitForFunction(()=>true);await h.locator('#note[data-kind=kijkt]').waitFor({state:'detached'});
      assert.equal(calls(state,'/functions/v1/gesprek').length,reads,'pasted text is not sent to the link reader');
      assert.equal(calls(state,'/functions/v1/regisseur').at(-1).body.gesprek.tekst,'Gemini: dit is waarschijnlijk vos, € 300 waard.','the server cleans amounts out (tested in haakjes-server)');
      // Saving: the gist goes along as AI messages under topic gemini; the full text and the link do not.
      for(const [key,value] of [['prijs','90'],['chest','50'],['length','80']]){await h.locator(`.pill[data-field=${key}]`).click();await h.locator('#say').fill(value);await h.locator('#say').press('Enter');}
      assert.deepEqual(await h.locator('.pill[data-state=nodig]').evaluateAll(l=>l.map(e=>e.dataset.field)),[]);assert.equal(await h.locator('#save').getAttribute('data-ready'),'true');
      await h.locator('#save').click();
      await page.waitForFunction(()=>document.body.dataset.screen==='shop');
      const saved=state.savedHooks;
      const text=JSON.stringify(saved);
      const gist=saved.p_hooks.messages.filter(m=>m.topic==='gemini');
      assert.deepEqual(gist.map(m=>[m.role,m.body]),withChat.gesprek_kern.map(k=>['ai',k]));
      assert.ok(saved.p_hooks.messages.filter(m=>m.topic==='bontsoort').every(m=>m.role==='ai'));
      assert.ok(!text.includes('dit is waarschijnlijk vos')&&!text.includes(link),'the full text and the link stay on this device');
      assert.deepEqual(saved.p_ai.gesprek,{bron:'geplakt',kern:2});
      const kraag=saved.p_hooks.hooks.find(x=>x.label==='Kraag');
      assert.deepEqual(saved.p_hooks.messages.filter(m=>m.hook===kraag.id&&m.body.startsWith('Uit je Gemini-gesprek: ')).map(m=>m.role),['ai'],'the sentence is saved once, as an AI message at the hook');
      assert.ok(!text.includes(withChat.haakjes[0].fragment),'the piece of conversation stays on this device');
      assert.deepEqual(state.errors,[]);
    }finally{await f.browser.close();}
  }
  console.log('Gemini-gesprek browser checks passed.');
})().catch(error=>{console.error(error);process.exit(1);});
