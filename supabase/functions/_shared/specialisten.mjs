// Specialisten van de haakjes-intake (docs/AI-SAMENWERKING.md, plan 14 december 2026).
// Een haakje heeft een onderdeel: een open lijst (knopen, voering, zakken, …). Voor een kernlijst is
// er een eigen specialist met vakkennis; elk ander onderdeel praat met de algemene specialist, maar
// wordt wel onder zijn eigen naam bewaard, zodat de kennisbank per onderdeel kan groeien.

// Hetzelfde onderdeel in andere woorden of enkelvoud/meervoud: één naam.
const SYNONYMS={
  bont:['bont','bontrand','bontkraag rand','vacht','pels','haar','haren','bontvacht'],
  stof:['stof','materiaal','wol','leer','suède','suede','shearling','lammy','tweed','katoen','zijde','fluweel','weefsel'],
  knopen:['knoop','knopen','knoopsluiting','knoopjes','knoopje'],
  ritsen:['rits','ritsen','ritssluiting','ritssluitingen','ritslipje','trekker'],
  kraag:['kraag','kragen','revers','bontkraag','sjaalkraag','opstaande kraag'],
  label:['label','labels','etiket','merklabel','waslabel','maatlabel'],
  constructie:['constructie','model','snit','silhouet','naden','naad','afwerking','pasvorm'],
  gebrek:['gebrek','gebreken','schade','vlek','vlekken','gat','gaten','slijtage','kale plek','reparatie','scheur'],
  zakken:['zak','zakken','steekzak','klepzak','opgestikte zak'],
  voering:['voering','voeringen','binnenvoering'],
  mouwen:['mouw','mouwen'],
  manchetten:['manchet','manchetten','mouwboord'],
  zoom:['zoom','zomen','onderrand'],
  ceintuur:['ceintuur','riem','strikceintuur'],
  gesp:['gesp','gespen'],
  capuchon:['capuchon','kap','hoodie'],
  epauletten:['epaulet','epauletten','schouderstuk'],
  schoudervullingen:['schoudervulling','schoudervullingen','schoudervulsel'],
  borduurwerk:['borduurwerk','borduursel','applicatie','applicaties','geborduurd'],
  sluiting:['sluiting','sluitingen','drukknoop','drukknopen','haak','haken','haakje en oog','klittenband'],
  bies:['bies','biezen','paspel','paspels','randafwerking'],
};
const LOOKUP=new Map(Object.entries(SYNONYMS).flatMap(([part,words])=>words.map(w=>[w,part])));
// Zonder onderdeel: de grove categorie van de regisseur.
const FROM_CATEGORY={materiaal:'stof',hardware:'sluiting',schade:'gebrek',label:'label',constructie:'constructie'};

// Kleine letters, alleen letters, cijfers, spaties en streepjes; hooguit 40 tekens. Leeg geeft ''.
export function normalizePart(raw){
  if(typeof raw!=='string')return '';
  const text=raw.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N} -]/gu,' ').replace(/\s+/g,' ').trim().slice(0,40).trim();
  if(!text)return '';
  if(LOOKUP.has(text))return LOOKUP.get(text);
  // "Hoornknopen", "bruine knopen", "kapotte rits": het laatste woord of een bekend deel ervan beslist.
  const words=text.split(' ');
  for(let i=words.length-1;i>=0;i--)if(LOOKUP.has(words[i]))return LOOKUP.get(words[i]);
  for(const [word,part] of LOOKUP)if(word.length>=4&&!word.includes(' ')&&text.endsWith(word))return part;
  return text;
}
// Het onderdeel van een haakje: wat de regisseur of Nikki noemde, anders de naam, anders de categorie.
export const KNOWN_PARTS=Object.keys(SYNONYMS);
export function partOf({onderdeel,naam,categorie}={}){
  const given=normalizePart(onderdeel);if(given)return given;
  const fromName=normalizePart(naam);
  if(KNOWN_PARTS.includes(fromName))return fromName;
  return FROM_CATEGORY[categorie]||fromName||'overig';
}

// Vakkennis per kernonderdeel: waar de specialist op let, wat een foto wel en niet laat zien, en wat helpt.
export const SPECIALISTEN={
  bont:{
    kennis:'Je kent bont: nerts, vos, persianer (karakoel), konijn, bever, mol, eekhoorn, lynx, wasbeer, bisam, opossum en geschoren varianten. Kenmerken: haarlengte, glans, dichtheid, onderwol, grannen (lange dekharen), patroon, kleurverloop per haar en hoe de vellen zijn verwerkt (uitgelaten banen, hele vellen, stukjes). Nerts: kort, glanzend, dicht, egale banen. Vos: lang, zacht, duidelijke grannen. Persianer: krullen op een leerachtige basis. Konijn: zacht, verhaart snel, vaak in kleine vellen.',
    foto:'Een foto laat glans, haarlengte en patroon goed zien, maar niet hoe het voelt, of het haar loslaat en of het leer soepel is. Bont kan geverfd of geschoren zijn.',
    helpt:'Een scherpe foto van dichtbij, haar opzij geblazen zodat de onderwol en de huid te zien zijn, en een foto van de binnenkant als de voering open kan.'},
  stof:{
    kennis:'Je kent materialen van vintage jassen: wol, kasjmier, kameelhaar, tweed, loden, leer (lam, geit, rund), suède, shearling (schapenvacht met wol aan één kant), lammy, imitatiebont en synthetische stoffen. Kenmerken: weving of nerf, dikte, glans, hoe de stof valt, pilling en de afwerking van de randen.',
    foto:'Een foto laat weving, nerf en glans redelijk zien, maar niet de samenstelling. Echt en imitatie leer of bont lijken op foto vaak op elkaar.',
    helpt:'Een foto van het label met de samenstelling, een snijkant of naad aan de binnenkant, en bij leer de achterkant van het leer.'},
  knopen:{
    kennis:'Je kent knopen: hoorn (nerf, koel, elke knoop iets anders), been, steenmot (corozo), parelmoer, hout, leer (gevlochten), metaal (messing, met merkreliëf), bakeliet en ander vroeg kunststof, en modern plastic (gegoten, alle knopen gelijk). Let op het aantal gaten of een oog aan de achterkant, of alle knopen gelijk zijn, en of er een reserveknoop is.',
    foto:'Een foto laat vorm, kleur en glans zien. Materiaal is op een foto vaak een gok: hoorn en goed kunststof lijken op elkaar. Of een knoop origineel is, zie je aan gelijke slijtage en hetzelfde garen.',
    helpt:'Een foto van dichtbij van de voor- en achterkant van een knoop, en of Nikki hem koel of warm voelt en of hij zwaar is.'},
  ritsen:{
    kennis:'Je kent ritsen: metaal (messing, aluminium) of kunststof, met tanden of spiraal, en merken op het lipje of de schuif zoals Talon, Riri, Lampo, YKK, Opti, Eclair en Zipp. Een merk en het type schuif helpen bij de periode. Let op of de rits origineel lijkt (zelfde kleur band, zelfde garen) of later vervangen.',
    foto:'Een foto laat het type tanden en soms het merk op het lipje zien. Kleine letters op een schuif zijn vaak onleesbaar.',
    helpt:'Een scherpe foto recht op het lipje en de achterkant van de schuif, en een foto van het einde van de rits.'},
  kraag:{
    kennis:'Je kent kraagvormen: sjaalkraag, reverskraag, opstaande kraag, peter-pankraag, trechterkraag, kapkraag en afneembare (bont)kragen. Let op vorm, materiaal, of hij afneembaar is (knoopjes of haakjes aan de onderkant) en hoe de randen zijn afgewerkt.',
    foto:'Vorm en materiaal zijn op een foto goed te zien. Of een kraag afneembaar is, zie je alleen aan de onderkant.',
    helpt:'Een foto van de kraag van opzij en van de onderkant, en of hij los kan.'},
  label:{
    kennis:'Je leest labels letterlijk: merk, maat, samenstelling, land van herkomst, wasvoorschrift en soms een bontkeurmerk of bontsoort. Lettertype, type label (geweven, gedrukt) en wasvoorschrift-symbolen helpen bij de periode.',
    foto:'Wat scherp en recht in beeld staat, is te lezen. Wat je niet kunt lezen, noem je onleesbaar. Een merk dat je herkent zonder het te lezen, noem je alleen als mogelijkheid.',
    helpt:'Een scherpe foto recht op het label, met genoeg licht, en ook van de achterkant van het waslabel.'},
  constructie:{
    kennis:'Je kent het maakwerk van jassen: model (trenchcoat, duffel, swing, cape, autojas, peacoat, blazer), mouwinzet (ingezet, raglan, kimono), naden, zakken, voering, beleg, splitten en de lengte. Handwerk zie je aan ongelijke steken en met de hand gezette voering.',
    foto:'Model en naden zijn op een foto goed te zien. Handwerk of machinewerk is alleen van dichtbij te zien.',
    helpt:'Een foto van het geheel op een hanger of paspop, en van dichtbij een naad aan de binnenkant.'},
  gebrek:{
    kennis:'Je beschrijft gebreken: vlek, kale plek, gat, mottenvraat, scheur, losse naad, ontbrekende knoop, verkleuring, droog of gebarsten leer, verharend bont. Noem plek, grootte ten opzichte van het onderdeel, kleur en rand, en of het bij dragen opvalt.',
    foto:'Een foto laat plek en grootte zien, niet de oorzaak of hoe diep het zit. Oorzaken zijn mogelijkheden, geen feiten.',
    helpt:'Een foto van dichtbij met iets van bekende maat ernaast, en of het voelbaar is of alleen zichtbaar.'},
};
export const ALGEMEEN={
  kennis:'Je kent vintage kleding in het algemeen: onderdelen, maakwerk, materialen en wat het voor een koper betekent.',
  foto:'Benoemen en beschrijven gaat op een foto redelijk; echtheid, ouderdom en exacte materialen niet.',
  helpt:'Een scherpere foto van dichtbij, of wat Nikki voelt of ziet als ze het vasthoudt.'};
export const specialistFor=part=>SPECIALISTEN[part]||ALGEMEEN;
// Het model per onderdeel. Kwaliteit eerst (Martijn, 14 december 2026): zonder eigen instelling het
// model van de regisseur, het zwaarste dat al is ingesteld.
export function specialistModel(env,part){
  const key='SPECIALIST_MODEL_'+String(part||'').toUpperCase().replace(/[^A-Z0-9]/g,'_');
  return (part&&SPECIALISTEN[part]&&env(key))||env('SPECIALIST_MODEL')||env('HAAKJE_MODEL')||env('REGISSEUR_MODEL')||env('ANALYSE_MODEL')||env('GEMINI_MODEL')||'';
}
// De namen waaronder een onderdeel in de kennisbank kan staan: zichzelf en zijn andere woorden.
// Oudere haakjes bewaarden soms de naam in plaats van het onderdeel ("knoop", "rits").
export function aliasesOf(part){
  const own=typeof part==='string'?part:'';
  return [...new Set([own,...(SYNONYMS[own]||[])].filter(p=>p&&p.length<=40))].slice(0,30);
}
