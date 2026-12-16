import test from 'node:test';
import assert from 'node:assert/strict';
// Haakjes-intake in the browser, the parts without DOM: placement (layout.js), fields (fields.js) and the
// hooks of a draft (hooks.js). The rules under test: normalized coordinates, the invisible origin flag,
// corrections, nothing of Nikki overwritten by the AI, and the unchanged product contract.
await import('../app/intake/steps.js');
await import('../app/haakjes/layout.js');
await import('../app/haakjes/fields.js');
await import('../app/haakjes/hooks.js');
const {layout:L,fields:F,hooks:H}=globalThis.GSFHaakjes, I=globalThis.GSFIntake;
const photo=(id,extra={})=>({id,w:1200,h:1600,role:'Detail',internal:false,main:false,...extra});
const start=()=>{const d=H.draft('00000000-0000-4000-8000-000000000001');d.photos=[photo('p1'),photo('p2')];return d;};
const answer={soort:'jas',velden:{bont:'Alleen kraag of rand',materiaal:'Leer',bontsoort:'Vos',model:'Autojas',kleur:'Zwart',lengte:'Lang',titel:'Lange leren jas',beschrijving:'Een lange jas.',bijzonderheden:['Ceintuur']},
  haakjes:[{foto:1,x:0.5,y:0.1,naam:'Kraag',waarde:'Bont',categorie:'materiaal'},{foto:1,x:0.52,y:0.5,naam:'Knoop',waarde:'Hoorn',categorie:'hardware'},{foto:2,x:0.2,y:0.8,naam:'Vlek',waarde:'',categorie:'schade'}],
  fotos:[{nr:1,rol:'Voorkant'},{nr:2,rol:'Achterkant'}],waarschuwingen:[],model:'gemini-test'};

test('a tap becomes a point on the photo between 0 and 1, the same on every screen size',()=>{
  // The same photo (3:4) on a phone and on a wide screen: the same spot gives the same normalized point.
  const phone=L.fit(390,480,0.75), wide=L.fit(1200,700,0.75,220);
  assert.deepEqual(phone,{x:15,y:0,w:360,h:480});
  assert.ok(wide.x>=220&&wide.x+wide.w<=980,'labels keep their room beside the photo');
  const a=L.toPhoto(phone.x+phone.w*0.25,phone.y+phone.h*0.6,phone), b=L.toPhoto(wide.x+wide.w*0.25,wide.y+wide.h*0.6,wide);
  assert.deepEqual(a,{x:0.25,y:0.6});assert.deepEqual(b,a);
  assert.equal(L.toPhoto(5,100,phone),null,'beside the photo is not on the photo');
  assert.equal(L.toPhoto(100,100,{x:0,y:0,w:0,h:0}),null);
  // And back: the point lands where it was tapped.
  const p=L.toStage(a.x,a.y,phone);assert.equal(Math.round(p.x),105);assert.equal(Math.round(p.y),288);
  assert.deepEqual(L.toStage(7,-3,phone),{x:375,y:0},'a value outside 0..1 is clamped, never drawn outside the photo');
  assert.equal(L.mode(390),'punten');assert.equal(L.mode(320),'punten');assert.equal(L.mode(900),'zij');
  assert.equal(L.hit([{id:'a',x:100,y:100},{id:'b',x:120,y:100}],117,101),'b');assert.equal(L.hit([{id:'a',x:100,y:100}],160,100),null);
  assert.deepEqual(L.crop(0,0,1200,1600),{x:0,y:0,w:640,h:640});
  const c=L.crop(1,1,1200,1600);assert.equal(c.x+c.w,1200);assert.equal(c.y+c.h,1600);
});

test('labels beside the photo stay near their point, never overlap and stay on screen',()=>{
  const box=L.fit(1000,600,0.75,220);
  const hooks=[{id:'a',x:0.2,y:0.50},{id:'b',x:0.3,y:0.51},{id:'c',x:0.1,y:0.52},{id:'d',x:0.8,y:0.02},{id:'e',x:0.9,y:0.99},{id:'f',x:0.7,y:0.98}];
  const out=L.sides(hooks,box,{stageH:600,labelH:44,gap:6});
  const side=s=>out.filter(l=>l.side===s).sort((p,q)=>p.ly-q.ly);
  assert.deepEqual(side('links').map(l=>l.id),['a','b','c']);assert.deepEqual(side('rechts').map(l=>l.id),['d','f','e']);
  for(const s of ['links','rechts']){
    const list=side(s);
    for(let i=1;i<list.length;i++)assert.ok(list[i].ly-list[i-1].ly>=50,'no overlap on '+s);
    for(const l of list)assert.ok(l.ly>=22&&l.ly<=600-22,'inside the stage');
  }
  assert.ok(out.find(l=>l.id==='a').lx<box.x&&out.find(l=>l.id==='d').lx>box.x+box.w);
  assert.equal(Math.round(out.find(l=>l.id==='a').ly),300,'a single label sits at the height of its point');
});

test('the origin flag: ai until Nikki changes the hook or opens a conversation, without an extra click',()=>{
  const d=start();H.merge(d,answer,['p1','p2']);
  assert.equal(d.hooks.length,3);assert.ok(d.hooks.every(h=>h.herkomst==='ai'&&h.x>=0&&h.x<=1&&h.y>=0&&h.y<=1));
  const [collar,button,stain]=d.hooks;
  H.edit(d,collar.id,{naam:'Kraag'});assert.equal(collar.herkomst,'ai','the same text is not a change');
  H.edit(d,collar.id,{waarde:'Vossenbont'});assert.equal(collar.herkomst,'mens');
  assert.deepEqual(d.corrections.map(c=>[c.kind,c.before,c.after]),[['waarde',{waarde:'Bont'},{waarde:'Vossenbont'}]]);
  H.edit(d,collar.id,{waarde:'Vos'});assert.equal(d.corrections.length,1,'one correction per hook and kind');assert.deepEqual(d.corrections[0].after,{waarde:'Vos'});
  H.edit(d,collar.id,{waarde:'Bont'});assert.equal(d.corrections.length,0,'back to the proposal is no correction');assert.equal(collar.herkomst,'mens','but Nikki did look at it');
  H.touch(d,button.id);assert.equal(button.herkomst,'mens');assert.equal(d.corrections.length,0);
  // Nikki's own hook, and a removed proposal.
  const own=H.add(d,{photo:'p2',x:0.33333,y:1.7});assert.equal(own.herkomst,'mens');assert.equal(own.x,0.3333);assert.equal(own.y,1);
  H.edit(d,own.id,{naam:'  Monogram  \n'});assert.equal(own.naam,'Monogram');
  H.remove(d,stain.id);
  assert.deepEqual(d.corrections.map(c=>c.kind),['verwijderd']);
  const sent=H.payload(d);
  assert.deepEqual(sent.hooks.map(h=>[h.label,h.origin,h.photoIndex]),[['Kraag','mens',0],['Knoop','mens',0],['Monogram','mens',1]]);
  assert.deepEqual(sent.corrections.map(c=>c.kind).sort(),['toegevoegd','verwijderd']);
  assert.ok(sent.hooks.every(h=>!('photo' in h)&&!('herkomst' in h)));
  // An unnamed hook (a tap by mistake) is never saved.
  H.add(d,{photo:'p1',x:0.9,y:0.9});assert.equal(H.payload(d).hooks.length,3);H.tidy(d);assert.equal(d.hooks.length,3);
});

test('looking again keeps everything of Nikki and only replaces untouched proposals',()=>{
  const d=start();H.merge(d,answer,['p1','p2']);
  const [collar,,stain]=d.hooks;
  H.edit(d,collar.id,{naam:'Sjaalkraag'});H.remove(d,stain.id);
  H.setField(d,'kleur','Donkerbruin','mens');
  const own=H.add(d,{photo:'p2',x:0.6,y:0.6});H.edit(d,own.id,{naam:'Label'});
  d.photos.push(photo('p3'));
  H.merge(d,{...answer,velden:{...answer.velden,kleur:'Zwart',lengte:'Knielang',model:''},
    haakjes:[{foto:1,x:0.51,y:0.11,naam:'Bontkraag',waarde:'Vos'},{foto:1,x:0.8,y:0.5,naam:'Zak',waarde:''},{foto:2,x:0.21,y:0.79,naam:'Slijtplek'},{foto:2,x:0.9,y:0.1,naam:'vlek'},{foto:2,x:0.1,y:0.1,naam:'Label'},{foto:3,x:0.5,y:0.5,naam:'Voering'},{foto:9,x:0.5,y:0.5,naam:'Niets'}]},['p1','p2','p3']);
  assert.deepEqual(d.hooks.map(h=>[h.naam,h.herkomst,h.photo]),[['Sjaalkraag','mens','p1'],['Label','mens','p2'],['Zak','ai','p1'],['Voering','ai','p3']]);
  assert.equal(d.fields.kleur,'Donkerbruin');assert.equal(d.origins.kleur,'mens');
  assert.equal(d.fields.lengte,'Knielang');assert.equal(d.origins.lengte,'ai');
  assert.equal(d.fields.model,undefined,'a proposal the AI no longer makes disappears');
  assert.deepEqual(d.corrections.find(c=>c.kind==='veld'),{id:d.corrections.find(c=>c.kind==='veld').id,ref:'veld:kleur',kind:'veld',before:{veld:'kleur',waarde:'Zwart'},after:{veld:'kleur',waarde:'Donkerbruin'}});
  // A removed photo takes its hooks along; the main photo is always one the boutique may show.
  assert.equal(d.photos.find(p=>p.main).id,'p1');
  H.removePhoto(d,'p1');assert.deepEqual(d.hooks.map(h=>h.naam),['Label','Voering']);assert.equal(d.photos.find(p=>p.main).id,'p2');
  d.photos[0].internal=true;H.mainPhoto(d);assert.equal(d.photos.find(p=>p.main).id,'p3');
});

test('the AI fills in the fur species like any other field (AI-SAMENWERKING, 14 December 2026); the product contract is the one of Nieuw stuk',()=>{
  const d=start();H.merge(d,{...answer,velden:{...answer.velden,bontsoort:null}},['p1','p2']);
  assert.equal(d.fields.bontsoort,undefined,'nothing seen, nothing filled in');
  assert.deepEqual(F.missing(d.fields,d.photos).map(m=>m.key),['bontsoort','prijs','chest','length'],'a fur piece still needs a species before the boutique');
  H.merge(d,answer,['p1','p2']);
  assert.equal(d.fields.bontsoort,'Vos');assert.equal(d.origins.bontsoort,'ai');
  assert.deepEqual(F.missing(d.fields,d.photos).map(m=>m.key),['prijs','chest','length'],'a species the AI saw is no longer missing');
  assert.deepEqual(F.missing({},[{internal:true}]).map(m=>m.key),['fotos','bont','materiaal','model','kleur','lengte','prijs','chest','length']);
  H.setField(d,'bontsoort','Vos','mens');H.setField(d,'prijs',F.parse('prijs','€ 125,50'),'mens');H.setField(d,'chest',F.parse('chest','56 cm'),'mens');H.setField(d,'length',F.parse('length','100,5'),'mens');
  assert.deepEqual(F.missing(d.fields,d.photos),[]);
  const product=I.product(F.answers(d.fields),d.id,[]);
  assert.deepEqual(product,{furClass:'Alleen kraag of rand',key:d.id,title:'Lange leren jas',description:'Een lange jas.',priceMinor:12550,material:'Leer',species:'Vos',model:'Autojas',colour:'Zwart',length:'Lang',fit:'',era:'',details:['Ceintuur'],measurements:[56,null,null,100.5],images:[]});
  assert.deepEqual(H.payload(d).origins,{bont:'ai',materiaal:'ai',bontsoort:'mens',model:'ai',kleur:'ai',lengte:'ai',prijs:'mens',chest:'mens',length:'mens',bijzonderheden:'ai',titel:'ai',beschrijving:'ai'});
  // No fur: no species. Full fur without a material: the material is fur.
  H.setField(d,'bont','Nee','mens');assert.equal(d.fields.bontsoort,undefined);assert.equal(I.product(F.answers(d.fields),d.id,[]).species,null);
  const e=H.draft();H.setField(e,'bont','Ja','mens');assert.equal(e.fields.materiaal,'Bont');
  // Without an own title the title is composed from what is known, never invented.
  delete d.fields.titel;assert.equal(F.title(d.fields),'Lange jas van leer');
});

test('quick understanding of what Nikki types: sure or not at all',()=>{
  assert.equal(F.parse('prijs','125'),125);assert.equal(F.parse('prijs','€ 1250,5'),1250.5);assert.equal(F.parse('prijs','rond de 100'),undefined);assert.equal(F.parse('prijs','0'),undefined);
  assert.equal(F.parse('chest','56'),56);assert.equal(F.parse('chest','56,5 cm'),56.5);assert.equal(F.parse('chest','5'),undefined,'5 cm is not a chest width');assert.equal(F.parse('chest','ongeveer 56'),undefined);
  assert.equal(F.parse('kleur','zwart'),'Zwart');assert.equal(F.parse('kleur','flessengroen'),'Flessengroen');assert.equal(F.parse('kleur','ik denk een soort groen maar ook blauw'),undefined);
  assert.equal(F.parse('lengte','lang'),'Lang');assert.equal(F.parse('lengte','tot op de enkel'),undefined,'a fixed choice takes no own words');
  assert.deepEqual(F.parse('bijzonderheden','ceintuur'),['Ceintuur']);assert.equal(F.parse('kleur','  '),undefined);
  assert.equal(F.show('prijs',125),'€ 125');assert.equal(F.show('prijs',125.5),'€ 125,50');assert.equal(F.show('chest',56.5),'56,5 cm');assert.equal(F.show('bijzonderheden',['A','B']),'A, B');assert.equal(F.show('kleur',undefined),'');
  // What comes out of a conversation uses the server's names for the measurements.
  assert.deepEqual(F.fromTalk({bontsoort:'Nerts',prijs:150,borst:56,ruglengte:98.5,bijzonderheden:['Monogram'],onbekend:'x',bont:'Misschien'}),{bontsoort:'Nerts',prijs:150,chest:56,length:98.5,bijzonderheden:['Monogram']});
  assert.equal(F.topic('chest'),'borst');assert.equal(F.topic('kleur'),'kleur');
});

test('conversations: what goes to the specialist stays within the server limits',()=>{
  const list=[];for(let i=0;i<30;i++)H.say(list,i%2?'ai':'mens','bericht '+i);
  assert.equal(H.say(list,'mens','   '),null);
  H.say(list,'mens','x'.repeat(900));
  const sent=H.recent(list);assert.ok(sent.length<=24);assert.equal(sent.at(-1).rol,'mens');assert.equal(sent.at(-1).tekst.length,600);
  const d=start();H.merge(d,answer,['p1','p2']);const hook=d.hooks[0];
  H.touch(d,hook.id);H.say(hook.berichten,'mens','Wat is dit?');H.say(hook.berichten,'ai','Een kraag.','claude-test');H.finding(d,hook.id,'Kraag van vossenbont volgens Nikki.');
  d.topics.prijs=[];H.say(d.topics.prijs,'mens','Wat vraag ik hiervoor?');d.topics.onzin=[{id:'x',rol:'mens',tekst:'x'}];
  const sentAll=H.payload(d);
  assert.deepEqual(sentAll.messages.map(m=>[m.hook?'haakje':m.topic,m.role,m.model]),[['haakje','mens',null],['haakje','ai','claude-test'],['prijs','mens',null]]);
  assert.equal(sentAll.hooks[0].finding,'Kraag van vossenbont volgens Nikki.');assert.equal(sentAll.hooks[0].origin,'mens');
});

test('the regisseur can say where it doubts; the doubt stays only on what is still the AI\'s',()=>{
  const d=start();
  H.merge(d,{...answer,twijfel:['bontsoort','merk','titel','kleur','bontsoort']},['p1','p2']);
  assert.deepEqual(d.twijfel,['bontsoort','kleur'],'only known fields that were filled in, once each');
  H.setField(d,'kleur','Donkerbruin','mens');
  assert.deepEqual(d.twijfel,['bontsoort'],'what Nikki set herself is no longer a doubt');
  H.merge(d,{...answer,twijfel:['kleur']},['p1','p2']);
  assert.deepEqual(d.twijfel,[],'a doubt about a field Nikki owns is not shown');
  assert.deepEqual(F.fromRegisseur({bontsoort:'Nerts'},'bontsoort').twijfel,[],'a doubt list must be a list');
});

test('a possibly protected or banned species gives a fixed warning that blocks nothing and is recorded on save',()=>{
  const d=start();
  H.merge(d,{...answer,soortmelding:'cites'},['p1','p2']);
  assert.deepEqual(d.melding,{soort:'cites',getoond:null,weg:null});
  assert.match(F.MELDINGEN.cites,/1947/);assert.match(F.MELDINGEN['honden-kattenbont'],/EU/);
  d.melding.getoond=1000;H.merge(d,{...answer,soortmelding:'cites'},['p1','p2']);
  assert.equal(d.melding.getoond,1000,'the same alert keeps when it was shown');
  H.setField(d,'prijs',100,'mens');H.setField(d,'chest',54,'mens');H.setField(d,'length',90,'mens');
  assert.deepEqual(F.missing(d.fields,d.photos),[],'the alert never adds a required step');
  d.melding.weg=2000;
  const ai=H.aiRecord(d,3000);
  assert.deepEqual(ai.soortmeldingen,[{soort:'cites',getoond:1000,weg:2000,opgeslagen:3000}]);
  assert.equal(ai.soort,'jas','the regisseur record stays');
  // A new look that no longer warns, or warns about something else, keeps the earlier warning (Codex review #79).
  H.merge(d,{...answer,soortmelding:'onzin'},['p1','p2']);assert.equal(d.melding,null);
  assert.deepEqual(H.aiRecord(d,4000).soortmeldingen,[{soort:'cites',getoond:1000,weg:2000,opgeslagen:4000}]);
  H.merge(d,{...answer,soortmelding:'honden-kattenbont'},['p1','p2']);
  assert.deepEqual(H.aiRecord(d,5000).soortmeldingen.map(m=>m.soort),['cites'],'a warning not yet shown is not recorded');
  d.melding.getoond=4500;
  assert.deepEqual(H.aiRecord(d,5000).soortmeldingen.map(m=>m.soort),['cites','honden-kattenbont']);
  const quiet=start();H.merge(quiet,{...answer,soortmelding:'cites'},['p1','p2']);
  assert.equal(H.aiRecord(quiet,1).soortmeldingen,undefined,'never shown, nothing recorded');
});

test('measurements in any unit, with margin and certainty kept for staff only (AI-SAMENWERKING, 14 December 2026)',()=>{
  assert.equal(F.parse('chest','21 inch'),53.3);assert.equal(F.parse('chest','21"'),53.3);assert.equal(F.parse('length','38,5 in'),97.8);
  assert.equal(F.parse('chest','54 cm'),54);assert.equal(F.parse('chest','2 inch'),undefined,'5 cm is not a coat measurement');
  assert.deepEqual(F.fromTalkMaten({borst:{marge:2,zekerheid:'middel',bron:'schatting'},mouw:{marge:99,zekerheid:'heel',bron:'?'},onbekend:{}}),
    {chest:{marge:2,zekerheid:'middel',bron:'schatting'},sleeve:{marge:null,zekerheid:null,bron:'nikki'}});
  const d=start();
  H.setField(d,'chest',54,'ai');H.measure(d,'chest',{marge:2,zekerheid:'middel',bron:'schatting'});
  assert.equal(d.origins.chest,'ai');assert.deepEqual(H.aiRecord(d,1).maten,{chest:{marge:2,zekerheid:'middel',bron:'schatting'}});
  H.measure(d,'prijs',{marge:1});assert.equal(d.maten.prijs,undefined,'only measurements have a margin');
  H.merge(d,{velden:{kleur:{waarde:'Zwart'}}},[]);
  assert.equal(d.fields.chest,54,'a new look by the regisseur keeps the specialist\'s estimate');assert.equal(d.maten.chest.marge,2);
  H.setField(d,'chest',55,'mens');
  assert.equal(H.talkField(d,'chest',52,{marge:2,zekerheid:'laag',bron:'schatting'}),false);
  assert.equal(d.fields.chest,55,'an AI estimate never overwrites Nikki\'s own measurement');assert.equal(d.origins.chest,'mens');
  assert.equal(H.talkField(d,'length',90,{marge:3,zekerheid:'middel',bron:'schatting'}),true);assert.equal(d.origins.length,'ai');
  assert.equal(H.talkField(d,'length',92,{marge:null,zekerheid:null,bron:'nikki'}),true);assert.equal(d.origins.length,'mens');
  assert.equal(d.maten.chest,undefined,'Nikki\'s own number has no margin from the AI');assert.equal(H.aiRecord(d,1).maten.chest,undefined);
});

test('a doubtful species, brand or period reaches the boutique only as "Vermoedelijk …", never in a composed title (Codex review #78)',()=>{
  const fields={bont:'Ja',materiaal:'Bont',bontsoort:'Vos',lengte:'Lang',merk:'Dior',periode:'Jaren 70',titel:'Lange vossenjas',prijs:100,chest:54,length:90};
  const origins={bont:'ai',materiaal:'ai',bontsoort:'ai',lengte:'ai',merk:'ai',periode:'ai',titel:'ai'};
  const sure=F.answers(fields,[],origins);
  assert.equal(sure.bontsoort,'Vos');assert.equal(sure.titel,'Lange vossenjas');
  const unsure=F.answers(fields,['bontsoort','merk'],origins);
  assert.equal(unsure.bontsoort,'Vermoedelijk vos');assert.equal(unsure.merk,'Vermoedelijk dior');assert.equal(unsure.periode,'Jaren 70');
  assert.equal(unsure.titel,'Lange jas','the AI title with the doubtful species is composed again without it');
  assert.equal(I.product(unsure,'x',[]).species,'Vermoedelijk vos');
  assert.equal(F.answers(fields,['bontsoort'],{...origins,titel:'mens'}).titel,'Lange vossenjas','Nikki\'s own title stays');
});
test('every hook carries its part to the save: the specialist\'s part, else its name; a new name drops an old part',()=>{
  const d=start();
  H.merge(d,{...answer,haakjes:[{...answer.haakjes[0],onderdeel:'Kraag'},{...answer.haakjes[1],onderdeel:'knopen'},answer.haakjes[2]]},['p1','p2']);
  const [collar,button,stain]=d.hooks;
  assert.equal(collar.onderdeel,'kraag');assert.equal(stain.onderdeel,'','the regisseur gave none');
  H.setPart(d,stain.id,'Gebrek');assert.equal(stain.onderdeel,'gebrek');assert.equal(stain.herkomst,'ai','learning the part is not Nikki looking at it');
  H.setPart(d,stain.id,'  ');assert.equal(stain.onderdeel,'gebrek','an empty answer keeps the part');
  H.edit(d,button.id,{naam:'Rits'});assert.equal(button.onderdeel,undefined,'renamed: the part follows the new name');
  assert.deepEqual(H.payload(d).hooks.map(h=>[h.label,h.part]),[['Kraag','kraag'],['Rits','rits'],['Vlek','gebrek']]);
});
test('a removed AI proposal keeps its part, so the knowledge base files the lesson under the right part',()=>{
  const d=start();
  H.merge(d,{...answer,haakjes:[{...answer.haakjes[1],onderdeel:'knopen'},answer.haakjes[2]]},['p1','p2']);
  const [button,stain]=d.hooks;
  assert.equal(button.ai.onderdeel,'knopen');assert.equal(stain.ai.onderdeel,undefined,'no part given: none invented');
  H.remove(d,button.id);
  assert.deepEqual(H.payload(d).corrections.find(c=>c.kind==='verwijderd').before,{naam:'Knoop',waarde:'Hoorn',x:0.52,y:0.5,onderdeel:'knopen'});
});

test('a saved piece opens with its hooks, conversations and origins; saving it again keeps everything and changes nothing on its own',()=>{
  const hash=c=>c.repeat(64), key='00000000-0000-4000-8000-000000000009';
  const record={key,title:'Lange leren jas',description:'Een jas.',priceMinor:12550,material:'Leer',species:'Vermoedelijk vos',model:'Autojas',colour:'Zwart',length:'Lang',fit:'',era:'',details:['Ceintuur'],measurements:[56,null,null,100],furClass:'Alleen kraag of rand',brand:''};
  const photos=[{id:'p1',path:key+'/'+hash('a')+'.jpg',hash:hash('a'),w:1200,h:1600,role:'Voorkant',main:true,internal:false},{id:'p2',path:key+'/'+hash('b')+'.jpg',hash:hash('b'),w:800,h:800,role:'Label',main:false,internal:true}];
  const h1='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const d=H.fromSaved({id:key,photos,fields:I.fromRecord(record),origins:{bontsoort:'ai',kleur:'ai'},
    hooks:[{id:h1,photo:hash('a'),x:'0.3000',y:'0.1080',label:'Kraag',value:'Vos',category:'materiaal',origin:'ai',finding:null,ai_original:{naam:'Kraag',waarde:'Vos'},position:1,part:'kraag'},
      {id:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',photo:hash('c'),x:0.5,y:0.5,label:'Weg',value:'',category:'overig',origin:'ai',position:2}],
    messages:[{id:'m2',hook_id:h1,topic:null,role:'mens',body:'Echt vos?',position:2},{id:'m3',hook_id:h1,topic:null,role:'ai',body:'Ja, de haren.',model:'gemini-test',position:3},
      {id:'m1',hook_id:null,topic:'prijs',role:'mens',body:'125,50',position:1},{id:'m4',hook_id:null,topic:'gemini',role:'ai',body:'Kern van het gesprek',position:4}]});
  assert.equal(d.id,key);assert.equal(d.edit,true);
  assert.deepEqual(d.hooks.map(h=>[h.naam,h.photo,h.x,h.herkomst,h.onderdeel]),[['Kraag','p1',0.3,'ai','kraag']],'a hook on a photo that is gone is left out');
  assert.deepEqual(d.hooks[0].berichten.map(m=>m.tekst),['Echt vos?','Ja, de haren.']);
  assert.equal(d.fields.bontsoort,'Vos','"Vermoedelijk" of the AI becomes a proposal with doubt again');assert.deepEqual(d.twijfel,['bontsoort']);
  assert.equal(d.origins.kleur,'ai');assert.equal(d.origins.materiaal,'mens','what Nikki entered before is hers');
  assert.equal(d.photos.find(p=>p.id==='p2').internal,true);assert.equal(d.photos.find(p=>p.main).id,'p1');
  // Saving again: the product and the hooks come back as they were, and the conversation the screen does not show stays.
  const A=F.answers(d.fields,d.twijfel,d.origins);
  assert.equal(A.bontsoort,'Vermoedelijk vos');assert.equal(A.titel,'Lange leren jas');
  const p=I.product(A,key,[]);
  for(const k of ['priceMinor','material','model','colour','length','measurements','details','furClass'])assert.deepEqual(p[k],record[k],k);
  const out=H.payload(d);
  assert.deepEqual(out.messages.map(m=>m.id).sort(),['m1','m2','m3','m4']);
  assert.deepEqual(out.corrections,[]);assert.equal(out.hooks[0].origin,'ai');
  // Opening and looking is not a correction; changing the AI hook is.
  H.edit(d,h1,{waarde:'Nerts'});
  assert.deepEqual(H.payload(d).corrections.map(c=>[c.kind,c.before,c.after]),[['waarde',{waarde:'Vos'},{waarde:'Nerts'}]]);
  // The regisseur on a piece without hooks fills empty fields only; Nikki's fields stay.
  const old=H.fromSaved({id:key,photos,fields:I.fromRecord(record),origins:{},hooks:[],messages:[]});
  H.merge(old,{velden:{materiaal:'Suède',kleur:'Bruin',merk:'Max Mara'},haakjes:[{foto:1,x:0.5,y:0.2,naam:'Knoop',waarde:'Hoorn',categorie:'hardware'}]},['p1','p2']);
  assert.equal(old.fields.materiaal,'Leer');assert.equal(old.fields.kleur,'Zwart');assert.equal(old.fields.merk,'Max Mara');assert.equal(old.origins.merk,'ai');
  assert.equal(old.hooks.length,1);
});

test('the round for older pieces keeps only the hooks of the regisseur, on the stored photos, as AI proposals',()=>{
  const out=H.aiHooks({velden:{kleur:'Rood'},haakjes:[{foto:2,x:0.4,y:0.3,naam:'Label',waarde:'Max Mara',categorie:'label',onderdeel:'Label'},{foto:9,x:0.1,y:0.1,naam:'Nergens'},{foto:1,x:0.2,y:0.2,naam:''},{foto:1,x:2,y:-1,naam:'Rand',categorie:'raar'}]},['a'.repeat(64),'b'.repeat(64)]);
  assert.equal(out.length,2);
  assert.deepEqual({...out[0],id:undefined},{id:undefined,photo:'b'.repeat(64),x:0.4,y:0.3,label:'Label',value:'Max Mara',category:'label',origin:'ai',part:'label',ai:{naam:'Label',waarde:'Max Mara',x:0.4,y:0.3,onderdeel:'label'}});
  assert.deepEqual([out[1].x,out[1].y,out[1].category],[1,0,'overig'],'kept on the photo');
  assert.ok(!JSON.stringify(out).includes('Rood'),'no fields');
  assert.deepEqual(H.aiHooks(null,['a'.repeat(64)]),[]);
});

test('a saved piece keeps the margin of an AI estimate and the species alerts shown before (Codex review #90)',()=>{
  const key='00000000-0000-4000-8000-000000000010',hash='a'.repeat(64);
  const record={key,title:'Jas',description:'',priceMinor:10000,material:'Leer',species:null,model:'Autojas',colour:'Zwart',length:'Lang',fit:'',era:'',details:[],measurements:[54,null,null,98],furClass:'Nee',brand:''};
  const ai={model:'x',maten:{chest:{marge:2,zekerheid:'middel',bron:'schatting'},length:{marge:1,zekerheid:'hoog',bron:'nikki'}},soortmeldingen:[{soort:'cites',getoond:1,weg:2,opgeslagen:3},{soort:'raar'}]};
  const d=H.fromSaved({id:key,photos:[{id:'p1',path:key+'/'+hash+'.jpg',hash,w:10,h:10,role:'Voorkant',main:true}],fields:I.fromRecord(record),origins:{chest:'ai',length:'mens'},ai,hooks:[],messages:[]});
  assert.deepEqual(d.maten,{chest:{marge:2,zekerheid:'middel',bron:'schatting'}},'only for a size that is still the AI estimate');
  // The regisseur does not measure: an estimate from a conversation stays when it looks again.
  H.merge(d,{velden:{}},['p1']);assert.equal(d.fields.chest,54);
  const out=H.aiRecord(d,9);
  assert.deepEqual(out.maten,{chest:{marge:2,zekerheid:'middel',bron:'schatting'}});
  assert.deepEqual(out.soortmeldingen,[{soort:'cites',getoond:1,weg:2,opgeslagen:3}],'the earlier alert stays in the report, with when it was saved');
});

test('the sentence from Nikki\'s Gemini conversation stays at its hook when a saved piece opens again, not in the conversation (16 December)',()=>{
  const hash='a'.repeat(64), key='00000000-0000-4000-8000-00000000000a', h1='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaab';
  const d=H.fromSaved({id:key,photos:[{id:'p1',path:key+'/'+hash+'.jpg',hash,w:10,h:10,role:'Voorkant',main:true}],fields:{},origins:{},
    hooks:[{id:h1,photo:hash,x:0.5,y:0.2,label:'Kraag',value:'Nerts',category:'materiaal',origin:'ai',position:1,part:'kraag'}],
    messages:[{id:'g1',hook_id:h1,topic:null,role:'ai',body:'Uit je Gemini-gesprek: brede sjaalkraag van nerts.',position:1},{id:'m1',hook_id:h1,topic:null,role:'mens',body:'Klopt dat?',position:2}]});
  assert.deepEqual(d.hooks[0].gesprek,{id:'g1',uitleg:'brede sjaalkraag van nerts.',fragment:''});
  assert.deepEqual(d.hooks[0].berichten.map(m=>m.tekst),['Klopt dat?']);
  const out=H.payload(d).messages.filter(m=>m.hook===h1);
  assert.deepEqual(out.map(m=>[m.id,m.role,m.body]),[['g1','ai','Uit je Gemini-gesprek: brede sjaalkraag van nerts.'],['m1','mens','Klopt dat?']],'saved again once, unchanged');
  assert.equal(d.hooks[0].herkomst,'ai','the sentence does not make the hook Nikki\'s');
});

test('a new Gemini conversation replaces what the old one said at a hook, also at a hook of Nikki (Codex review #92)',()=>{
  const d=start();H.setChat(d,'Gemini: kraag van nerts.');
  const said=(uitleg,fragment)=>({...answer,haakjes:[{foto:1,x:0.5,y:0.1,naam:'Kraag',waarde:'Bont',categorie:'materiaal',uit_gesprek:uitleg,fragment}],uit_gesprek:[],gesprek_kern:[]});
  H.merge(d,said('Gemini zegt nerts.','Gemini: nerts.'),['p1','p2']);
  const kraag=d.hooks.find(h=>h.naam==='Kraag');assert.equal(kraag.gesprek.uitleg,'Gemini zegt nerts.');
  H.touch(d,kraag.id);assert.equal(kraag.herkomst,'mens');
  H.setChat(d,'Gemini: kraag van vos.');
  assert.equal(kraag.gesprek,undefined,'the old sentence and piece are gone at once');
  H.merge(d,said('Gemini zegt vos.','Gemini: vos.'),['p1','p2']);
  const again=d.hooks.find(h=>h.naam==='Kraag');assert.equal(again.id,kraag.id,'Nikki\'s hook stays');
  assert.deepEqual([again.gesprek.uitleg,again.gesprek.fragment],['Gemini zegt vos.','Gemini: vos.']);
  H.setChat(d,'');assert.equal(again.gesprek,undefined);
});
