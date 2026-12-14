// Haakjes-intake: de productvelden. Welke er zijn, wat er nog ontbreekt, en snel begrijpen van wat Nikki typt
// zonder dat er een model aan te pas komt. Zuivere functies; de vertaling naar het productcontract blijft
// die van Nieuw stuk (GSFIntake.product in app/intake/steps.js), zodat er één contract is.
// Regels: maten in cm, een ontbrekende maat is null; niets verzinnen. De AI vult alles in wat hij ziet, ook
// de bontsoort (docs/AI-SAMENWERKING.md); waar hij twijfelt staat dat erbij.
(function (root) {
  var I = root.GSFIntake;
  // soort: 'keuze' = één uit een vaste lijst; 'lijst' = één uit een lijst of eigen woord; 'meer' = meerdere;
  // 'euro', 'cm', 'tekst' (één regel), 'lang' (meer regels). nodig: zonder dit kan het stuk niet de boetiek in.
  var DEFS = [
    { key: 'bont', label: 'Bont', soort: 'keuze', nodig: true },
    { key: 'materiaal', label: 'Materiaal', soort: 'lijst', nodig: true },
    { key: 'bontsoort', label: 'Bontsoort', soort: 'lijst', nodig: true, bijBont: true },
    { key: 'model', label: 'Model', soort: 'lijst', nodig: true },
    { key: 'kleur', label: 'Kleur', soort: 'lijst', nodig: true },
    { key: 'lengte', label: 'Lengte', soort: 'keuze', nodig: true },
    { key: 'prijs', label: 'Prijs', soort: 'euro', nodig: true },
    { key: 'chest', label: 'Borstbreedte', soort: 'cm', nodig: true },
    { key: 'length', label: 'Ruglengte', soort: 'cm', nodig: true },
    { key: 'shoulder', label: 'Schouderbreedte', soort: 'cm' },
    { key: 'sleeve', label: 'Mouwlengte', soort: 'cm' },
    { key: 'pasvorm', label: 'Pasvorm', soort: 'keuze' },
    { key: 'periode', label: 'Periode', soort: 'keuze' },
    { key: 'merk', label: 'Merk', soort: 'lijst' },
    { key: 'bijzonderheden', label: 'Bijzonderheden', soort: 'meer' },
    { key: 'titel', label: 'Titel', soort: 'tekst' },
    { key: 'beschrijving', label: 'Beschrijving', soort: 'lang' }
  ];
  var BY = {}; DEFS.forEach(function (d) { BY[d.key] = d; });
  // De velden waarover de regisseur twijfel kan melden (zelfde lijst als supabase/functions/regisseur).
  // Vaste teksten bij een mogelijk beschermde of verboden soort (docs/AI-SAMENWERKING.md, grens 4). De
  // melding blokkeert niets; wanneer hij te zien was en dat Nikki doorging, gaat mee in het AI-verslag.
  // Geen juridisch advies: deze teksten laat Martijn vóór de lancering nakijken.
  var MELDINGEN = {
    'honden-kattenbont': 'Dit bont lijkt mogelijk van hond of kat. De EU verbiedt de handel in honden- en kattenbont, voor zover bekend ook voor vintage. Verkopen kan een boete en inbeslagname opleveren. Twijfel je, laat het eerst nakijken.',
    cites: 'Dit bont lijkt mogelijk van een beschermde soort (CITES, zoals luipaard of ocelot). In de EU mag zo’n stuk zonder certificaat alleen verkocht worden als het van vóór 1947 is. Verkopen zonder kan een boete en inbeslagname opleveren. Twijfel je, laat het eerst nakijken.'
  };
  var TWIJFEL = ['bont', 'materiaal', 'bontsoort', 'model', 'kleur', 'lengte', 'pasvorm', 'periode', 'merk'];
  // De namen die de serverfuncties gebruiken voor de maten (supabase/functions/haakje).
  var CM = { borst: 'chest', schouder: 'shoulder', mouw: 'sleeve', ruglengte: 'length' };
  function has(v) { return Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && v !== '' && v !== I.SKIP; }
  function active(fields) { return DEFS.filter(function (d) { return !d.bijBont || I.hasFur(fields); }); }
  function options(key, learned) {
    var base = I.LISTS[key] || [], own = (learned && learned[key]) || [];
    return base.concat(own.filter(function (w) { return base.indexOf(w) < 0; }));
  }
  // De titel is nooit een open vraag: zonder eigen titel wordt hij samengesteld uit wat bekend is.
  function title(fields) { return has(fields.titel) ? String(fields.titel) : I.composeTitle(fields); }
  // Wat er nog nodig is voordat het stuk de boetiek in kan. photos: [{internal}].
  function missing(fields, photos) {
    var list = active(fields).filter(function (d) { return d.nodig && !has(fields[d.key]); }).map(function (d) { return { key: d.key, label: d.label }; });
    if (!(photos || []).some(function (p) { return !p.internal; })) list.unshift({ key: 'fotos', label: 'Foto voor de boetiek' });
    return list;
  }
  function number(text) {
    var clean = String(text).trim().replace(/^€\s*/, '').replace(/\s*(cm|centimeter|euro)\.?$/i, '').replace(',', '.');
    return /^\d{1,7}(\.\d{1,2})?$/.test(clean) ? Number(clean) : NaN;
  }
  function cap(text) { return text.charAt(0).toUpperCase() + text.slice(1); }
  // Wat Nikki typt of aantikt, omgezet naar een waarde voor dit veld. undefined = niet zeker te begrijpen;
  // dan gaat de zin naar het gesprek (functie haakje) in plaats van dat we iets raden.
  function parse(key, text, learned) {
    var def = BY[key], raw = String(text === undefined || text === null ? '' : text).trim().replace(/\s+/g, ' ');
    if (!def || !raw) return undefined;
    if (def.soort === 'euro') { var p = number(raw); return p > 0 && p <= 1000000 ? Math.round(p * 100) / 100 : undefined; }
    if (def.soort === 'cm') {
      // Inches mogen ook ("21 inch", 21"): omgerekend naar cm, op één decimaal.
      var inch = /^(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:inch(?:es)?|in|"|”|'')\.?$/i.exec(raw);
      var c = inch ? Number(inch[1].replace(',', '.')) * 2.54 : number(raw);
      return c >= 10 && c <= 250 ? Math.round(c * 10) / 10 : undefined;
    }
    if (def.soort === 'tekst') return raw.slice(0, 200);
    if (def.soort === 'lang') return String(text).trim().slice(0, 4000);
    var list = options(key, learned), found = list.filter(function (o) { return o.toLowerCase() === raw.toLowerCase(); })[0];
    if (found) return def.soort === 'meer' ? [found] : found;
    if (def.soort === 'keuze') return undefined;
    // Een eigen woord: alleen een korte naam (letters), geen hele zin.
    if (raw.length <= 40 && /^[\p{L}][\p{L}\d '’&.-]*$/u.test(raw) && raw.split(' ').length <= 4) return def.soort === 'meer' ? [cap(raw)] : cap(raw);
    return undefined;
  }
  function show(key, value) {
    if (!has(value)) return '';
    var def = BY[key] || {};
    if (def.soort === 'euro') return '€ ' + String(Number(value).toFixed(2)).replace('.', ',').replace(',00', '');
    if (def.soort === 'cm') return String(value).replace('.', ',') + ' cm';
    return Array.isArray(value) ? value.join(', ') : String(value);
  }
  // Voorstellen van de regisseur (supabase/functions/regisseur) naar veldsleutels. Alles wordt ingevuld met
  // herkomst "ai", ook de bontsoort; twijfel = de velden waarover de regisseur zelf twijfelt.
  function fromRegisseur(velden, twijfel) {
    var out = { fields: {}, twijfel: [] }, v = velden || {};
    ['bont', 'materiaal', 'bontsoort', 'model', 'kleur', 'lengte', 'pasvorm', 'periode', 'merk', 'titel', 'beschrijving'].forEach(function (k) { if (typeof v[k] === 'string' && v[k].trim()) out.fields[k] = v[k].trim(); });
    if (Array.isArray(v.bijzonderheden) && v.bijzonderheden.length) out.fields.bijzonderheden = v.bijzonderheden.filter(function (x) { return typeof x === 'string' && x.trim(); }).slice(0, 30);
    if (I.LISTS.bont.indexOf(out.fields.bont) < 0) delete out.fields.bont;
    out.twijfel = (Array.isArray(twijfel) ? twijfel : []).filter(function (k, i, all) { return TWIJFEL.indexOf(k) >= 0 && all.indexOf(k) === i && has(out.fields[k]); });
    return out;
  }
  // Wat uit een gesprek komt (supabase/functions/haakje): Nikki heeft het zelf gezegd, dus het telt als haar antwoord.
  function fromTalk(velden) {
    var out = {}, v = velden || {};
    Object.keys(v).forEach(function (k) {
      var key = CM[k] || k, def = BY[key];
      if (!def) return;
      if (def.soort === 'meer') { if (Array.isArray(v[k]) && v[k].length) out[key] = v[k].slice(0, 30); }
      else if (def.soort === 'euro' || def.soort === 'cm') { if (typeof v[k] === 'number' && v[k] > 0) out[key] = v[k]; }
      else if (key === 'bont') { if (I.LISTS.bont.indexOf(v[k]) >= 0) out[key] = v[k]; }
      else if (typeof v[k] === 'string' && v[k].trim()) out[key] = v[k].trim();
    });
    return out;
  }
  // Marge, zekerheid en bron per maat uit een gesprek, met de veldsleutels van dit scherm (borst → chest).
  function fromTalkMaten(maten) {
    var out = {}, m = maten || {};
    Object.keys(CM).forEach(function (k) {
      var r = m[k]; if (!r || typeof r !== 'object') return;
      out[CM[k]] = { marge: typeof r.marge === 'number' && r.marge >= 0 && r.marge <= 30 ? r.marge : null,
        zekerheid: ['laag', 'middel', 'hoog'].indexOf(r.zekerheid) >= 0 ? r.zekerheid : null, bron: r.bron === 'schatting' ? 'schatting' : 'nikki' };
    });
    return out;
  }
  // Wat in de winkel als feit mag staan (docs/AI-SAMENWERKING.md, grens 2): een bontsoort, merk of periode
  // waarover de AI twijfelt en die Nikki niet zelf zette, wordt "Vermoedelijk …" en komt niet in een
  // samengestelde titel. Zo'n twijfel staat in doubt (de veldsleutels), alleen voor velden met herkomst ai.
  var CLAIMS = ['bontsoort', 'merk', 'periode'];
  function answers(fields, doubt, origins) {
    var unsure = CLAIMS.filter(function (k) { return has(fields[k]) && (doubt || []).indexOf(k) >= 0; });
    var plain = {}; Object.keys(fields).forEach(function (k) { if (unsure.indexOf(k) < 0) plain[k] = fields[k]; });
    var A = {}; DEFS.forEach(function (d) { if (has(fields[d.key])) A[d.key] = fields[d.key]; });
    unsure.forEach(function (k) { A[k] = 'Vermoedelijk ' + String(fields[k]).charAt(0).toLowerCase() + String(fields[k]).slice(1); });
    // Een eigen titel van Nikki blijft; een titel van de AI met een twijfelachtige soort wordt opnieuw samengesteld.
    var ownTitle = has(fields.titel) && !(unsure.length && (origins || {}).titel === 'ai');
    A.titel = ownTitle ? String(fields.titel) : I.composeTitle(plain);
    if (!Array.isArray(A.bijzonderheden)) A.bijzonderheden = [];
    return A;
  }
  // Het onderwerp voor de serverfunctie: de maten heten daar borst, schouder, mouw en ruglengte.
  function topic(key) { var name = key; Object.keys(CM).forEach(function (k) { if (CM[k] === key) name = k; }); return name; }
  root.GSFHaakjes = root.GSFHaakjes || {};
  root.GSFHaakjes.fields = { DEFS: DEFS, BY: BY, has: has, active: active, options: options, title: title, missing: missing, parse: parse, show: show, fromRegisseur: fromRegisseur, fromTalk: fromTalk, fromTalkMaten: fromTalkMaten, answers: answers, topic: topic, MELDINGEN: MELDINGEN };
})(typeof window !== 'undefined' ? window : globalThis);
