// Haakjes-intake: de haakjes van één stuk in het concept op dit toestel. Zuivere functies op een gewoon object,
// zonder DOM, netwerk of opslag (tests/haakjes.test.mjs).
// Regels (CLAUDE.md): coördinaten genormaliseerd op de foto (0 tot 1), nooit pixels. Elk haakje heeft een
// herkomst: 'ai' tot Nikki het aanpast of er een gesprek over opent, daarna 'mens', zonder extra klik.
// Alleen 'mens' telt later als leervoorbeeld. Elke aanpassing van een AI-voorstel wordt als correctie bewaard.
(function (root) {
  var F = root.GSFHaakjes.fields, round4 = root.GSFHaakjes.layout.round4;
  var CATEGORIES = ['materiaal', 'hardware', 'schade', 'label', 'constructie', 'overig'];
  var MAX_HOOKS = 40, MAX_NAME = 60, MAX_VALUE = 200, MAX_TEXT = 600, NEAR = 0.06;
  function uuid() {
    if (root.crypto && root.crypto.randomUUID) return root.crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function () { return Math.floor(Math.random() * 16).toString(16); });
  }
  function line(v, max) { return String(v === undefined || v === null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }
  function draft(id) {
    return { id: id || uuid(), at: Date.now(), soort: '', photos: [], hooks: [], fields: {}, origins: {}, topics: {}, corrections: [], dismissed: [], ai: null, warnings: [], twijfel: [], melding: null, meldingen: [], maten: {}, gesprek: null };
  }
  function find(d, id) { return d.hooks.filter(function (h) { return h.id === id; })[0] || null; }
  function onPhoto(d, photo) { return d.hooks.filter(function (h) { return h.photo === photo; }); }
  // Eén correctie per haakje (of veld) en soort: wie drie keer verbetert, laat één correctie achter, met het
  // voorstel van de AI als 'voor' en het laatste woord van Nikki als 'na'.
  function correct(d, ref, kind, before, after) {
    var same = JSON.stringify(before) === JSON.stringify(after);
    var old = d.corrections.filter(function (c) { return c.ref === ref && c.kind === kind; })[0];
    if (old) {
      if (JSON.stringify(old.before) === JSON.stringify(after)) d.corrections.splice(d.corrections.indexOf(old), 1); // terug naar het voorstel: geen correctie
      else old.after = after;
    } else if (!same) d.corrections.push({ id: uuid(), ref: ref, kind: kind, before: before, after: after });
  }
  // Nikki tikt op de foto: een nieuw haakje van haarzelf.
  function add(d, at) {
    if (d.hooks.length >= MAX_HOOKS) return null;
    var hook = { id: uuid(), addId: uuid(), photo: at.photo, x: round4(at.x), y: round4(at.y), naam: '', waarde: '', categorie: 'overig', herkomst: 'mens', bevinding: '', ai: null, berichten: [] };
    d.hooks.push(hook); return hook;
  }
  function edit(d, id, change) {
    var hook = find(d, id); if (!hook) return null;
    ['naam', 'waarde'].forEach(function (key) {
      if (change[key] === undefined) return;
      var next = line(change[key], key === 'naam' ? MAX_NAME : MAX_VALUE);
      if (next === hook[key]) return;
      hook[key] = next; hook.herkomst = 'mens';
      // Een nieuwe naam kan een ander onderdeel zijn: dat volgt dan uit de naam.
      if (key === 'naam') delete hook.onderdeel;
      if (hook.ai) { var b = {}, a = {}; b[key] = hook.ai[key]; a[key] = next; correct(d, id, key === 'naam' ? 'hernoemd' : 'waarde', b, a); }
    });
    return hook;
  }
  // Het onderdeel dat de specialist vaststelde (knopen, voering, …). Verandert de herkomst niet.
  function setPart(d, id, part) { var hook = find(d, id); if (hook && typeof part === 'string' && part.trim()) hook.onderdeel = line(part, 40).toLowerCase(); return hook; }
  // Een gesprek openen maakt het haakje van Nikki: ze heeft ernaar gekeken.
  function touch(d, id) { var hook = find(d, id); if (hook) hook.herkomst = 'mens'; return hook; }
  function remove(d, id) {
    var hook = find(d, id); if (!hook) return;
    d.hooks.splice(d.hooks.indexOf(hook), 1);
    d.corrections = d.corrections.filter(function (c) { return c.ref !== id; });
    if (hook.ai) {
      // Een weggehaald voorstel is zelf een correctie, en komt bij opnieuw kijken niet terug.
      d.corrections.push({ id: uuid(), ref: id, kind: 'verwijderd', before: hook.ai, after: null });
      d.dismissed.push({ photo: hook.photo, naam: String(hook.ai.naam).toLowerCase(), x: hook.ai.x, y: hook.ai.y });
    }
  }
  // Haakjes zonder naam zijn niet af (Nikki tikte op de foto en bedacht zich): die verdwijnen stil.
  function tidy(d, keep) { d.hooks = d.hooks.filter(function (h) { return h.naam || h.id === keep; }); }
  function say(list, rol, tekst, model) {
    var message = { id: uuid(), rol: rol === 'ai' ? 'ai' : 'mens', tekst: String(tekst).trim().slice(0, 2000) };
    if (!message.tekst) return null;
    if (model) message.model = String(model).slice(0, 80);
    list.push(message); return message;
  }
  // De berichten die meegaan naar de specialist: de laatste, binnen de grenzen van de server.
  function recent(list, max) {
    var out = list.slice(-(max || 24)).map(function (m) { return { rol: m.rol, tekst: m.tekst.slice(0, MAX_TEXT) }; });
    while (out.length && out[0].rol === 'ai' && out.length > 1 && out.length >= (max || 24)) out.shift();
    return out;
  }
  function finding(d, id, text) {
    var hook = find(d, id); if (!hook) return;
    var next = line(text, 1000); if (!next || next === hook.bevinding) return;
    correct(d, id, 'bevinding', { bevinding: hook.ai ? '' : null }, { bevinding: next });
    hook.bevinding = next;
  }
  // Een veld zetten. origin 'mens': Nikki koos of zei het. Was er een AI-waarde, dan is dat een correctie.
  function setField(d, key, value, origin) {
    if (!F.BY[key]) return;
    var was = d.fields[key], wasAi = d.origins[key] === 'ai';
    if (F.has(value)) d.fields[key] = value; else delete d.fields[key];
    if (origin === 'mens') {
      if (wasAi || d.corrections.some(function (c) { return c.ref === 'veld:' + key; })) correct(d, 'veld:' + key, 'veld', { veld: key, waarde: wasAi ? was : undefined }, { veld: key, waarde: F.has(value) ? value : null });
      if (F.has(value)) d.origins[key] = 'mens'; else delete d.origins[key];
      if (Array.isArray(d.twijfel)) d.twijfel = d.twijfel.filter(function (k) { return k !== key; });
      if (d.maten) delete d.maten[key];
    } else if (F.has(value)) d.origins[key] = 'ai';
    if (key === 'bont') {
      // Helemaal bont en nog geen materiaal: dan is het materiaal bont. Zonder bont vervalt de bontsoort.
      if (value === 'Ja' && !F.has(d.fields.materiaal)) { d.fields.materiaal = 'Bont'; d.origins.materiaal = origin === 'mens' ? 'mens' : 'ai'; }
      if (value === 'Nee') { delete d.fields.bontsoort; delete d.origins.bontsoort; }
    }
  }
  // Het antwoord van de regisseur verwerken. photoIds: de foto's in de volgorde waarin ze zijn verstuurd.
  // Alles van Nikki (herkomst 'mens') blijft staan; alleen onaangeraakte AI-voorstellen worden vervangen.
  function merge(d, result, photoIds) {
    var r = result || {}, got = F.fromRegisseur(r.velden, r.twijfel);
    if (typeof r.soort === 'string' && r.soort.trim()) d.soort = r.soort.trim().slice(0, 40);
    F.DEFS.forEach(function (def) {
      var key = def.key;
      if (d.origins[key] === 'mens') return;
      // Een maat die de specialist uit het gesprek schatte, laat de regisseur staan: hij meet zelf niet.
      if (d.maten && d.maten[key] && !F.has(got.fields[key])) return;
      if (F.has(got.fields[key])) setField(d, key, got.fields[key], 'ai');
      else if (d.origins[key] === 'ai') { delete d.fields[key]; delete d.origins[key]; }
    });
    // Twijfel geldt alleen voor wat nog van de AI is; wat Nikki zelf zette valt erbuiten.
    d.twijfel = got.twijfel.filter(function (k) { return d.origins[k] === 'ai'; });
    d.hooks = d.hooks.filter(function (h) { return h.herkomst === 'mens' || photoIds.indexOf(h.photo) < 0; });
    var close = function (a, b) { return a.photo === b.photo && Math.abs(a.x - b.x) < NEAR && Math.abs(a.y - b.y) < NEAR; };
    (Array.isArray(r.haakjes) ? r.haakjes : []).forEach(function (h) {
      var photo = photoIds[h.foto - 1];
      if (!photo || d.hooks.length >= MAX_HOOKS) return;
      var next = { photo: photo, x: round4(h.x), y: round4(h.y), naam: line(h.naam, MAX_NAME), waarde: line(h.waarde, MAX_VALUE) };
      if (!next.naam) return;
      var lower = next.naam.toLowerCase();
      var fromChat = d.gesprek && typeof h.uit_gesprek === 'string' && h.uit_gesprek.trim() ? { id: uuid(), uitleg: line(h.uit_gesprek, 300), fragment: String(h.fragment || '').trim().slice(0, 1500) } : null;
      // Niet terugzetten wat Nikki weghaalde, en niets bovenop een haakje van Nikki. Wel krijgt haar haakje
      // wat haar Gemini-gesprek over dat onderdeel zei, als het dat nog niet had.
      if (d.dismissed.some(function (x) { return x.photo === photo && (x.naam === lower || close(x, next)); })) return;
      var same = d.hooks.filter(function (x) { return x.photo === photo && (close(x, next) || x.naam.toLowerCase() === lower); })[0];
      if (same) { if (fromChat && !same.gesprek) same.gesprek = fromChat; return; }
      var part = line(h.onderdeel, 40).toLowerCase(), ai = { naam: next.naam, waarde: next.waarde, x: next.x, y: next.y };
      // Het onderdeel gaat mee in het voorstel: een weggehaald voorstel komt zo in de kennisbank bij het goede onderdeel.
      if (part) ai.onderdeel = part;
      d.hooks.push({ id: uuid(), addId: null, photo: photo, x: next.x, y: next.y, naam: next.naam, waarde: next.waarde, categorie: CATEGORIES.indexOf(h.categorie) >= 0 ? h.categorie : 'overig',
        onderdeel: part, herkomst: 'ai', bevinding: '', ai: ai, berichten: [], gesprek: fromChat });
    });
    (Array.isArray(r.fotos) ? r.fotos : []).forEach(function (f) {
      var photo = d.photos.filter(function (p) { return p.id === photoIds[f.nr - 1]; })[0];
      if (photo && !photo.roleByHand && typeof f.rol === 'string') photo.role = f.rol;
    });
    d.warnings = (Array.isArray(r.waarschuwingen) ? r.waarschuwingen : []).slice(0, 5);
    // Een melding over de soort: blijft staan (met wanneer hij getoond is) zolang de AI dezelfde soort meldt.
    // Een eerder getoonde melding die nu verdwijnt of verandert, gaat naar de geschiedenis: ook dan is vastgelegd
    // dat Nikki gewaarschuwd werd en doorging.
    var kind = F.MELDINGEN[r.soortmelding] ? r.soortmelding : null;
    if (d.melding && d.melding.getoond && d.melding.soort !== kind) d.meldingen = (d.meldingen || []).concat([d.melding]).slice(-10);
    d.melding = !kind ? null : d.melding && d.melding.soort === kind ? d.melding : { soort: kind, getoond: null, weg: null };
    // Het AI-verslag zonder de stukjes gesprek: die blijven op dit toestel (en houden het verslag klein).
    d.ai = { soort: r.soort || '', velden: r.velden || {}, model: r.model || '',
      haakjes: (Array.isArray(r.haakjes) ? r.haakjes : []).map(function (h) { var c = Object.assign({}, h); delete c.fragment; return c; }) };
    chatResult(d, r);
    mainPhoto(d);
  }
  // ---- Nikki's eigen gesprek met Gemini over dit stuk (docs/haakjes-intake/GEMINI-GESPREK.md) ----
  var CHAT_TOPIC = 'gemini', CHAT_PREFIX = 'Uit je Gemini-gesprek: ';
  // De tekst (geplakt of uit een deellink) staat alleen in het concept op dit toestel. Leeg = geen gesprek.
  function setChat(d, tekst, link) {
    var text = String(tekst || '').trim().slice(0, 30000);
    if (!text) { d.gesprek = null; dropChatNotes(d); d.hooks.forEach(function (h) { delete h.gesprek; }); return null; }
    if (d.gesprek && d.gesprek.tekst === text) return d.gesprek;
    // Een ander gesprek: wat uit het vorige kwam (ook bij haakjes van Nikki) vervalt; opnieuw kijken vult het weer.
    d.hooks.forEach(function (h) { delete h.gesprek; });
    d.gesprek = { tekst: text, link: link || '', kern: [], at: Date.now() };
    return d.gesprek;
  }
  function dropChatNotes(d) {
    Object.keys(d.topics).forEach(function (k) { d.topics[k] = d.topics[k].filter(function (m) { return m.bron !== CHAT_TOPIC; }); if (!d.topics[k].length) delete d.topics[k]; });
  }
  // Wat de regisseur uit het gesprek haalde: per gegeven één zin uitleg (als bericht van de AI in het gesprek
  // over dat gegeven, zodat Nikki ziet waarom), en de kern van het gesprek. Bij opnieuw kijken wordt dat vervangen.
  function chatResult(d, r) {
    if (!d.gesprek) return;
    dropChatNotes(d);
    (Array.isArray(r.uit_gesprek) ? r.uit_gesprek : []).forEach(function (u) {
      if (!u || !F.BY[u.veld] || typeof u.uitleg !== 'string') return;
      var list = d.topics[u.veld] = d.topics[u.veld] || [], m = say(list, 'ai', CHAT_PREFIX + line(u.uitleg, 300), r.model);
      if (m) m.bron = CHAT_TOPIC; else if (!list.length) delete d.topics[u.veld];
    });
    d.gesprek.kern = (Array.isArray(r.gesprek_kern) ? r.gesprek_kern : []).map(function (k) { return line(k, 300); }).filter(Boolean).slice(0, 8);
    d.gesprek.ids = d.gesprek.kern.map(function () { return uuid(); });
    d.gesprek.model = r.model || '';
  }
  // Wat er bij opslaan mee gaat als AI-verslag (alleen beheer): het voorstel van de regisseur, en een
  // getoonde soortmelding met wanneer Nikki hem zag, wegtikte en toch opsloeg.
  // Een gegeven uit een gesprek. Een maat die de AI zelf schatte, blijft van de AI (met marge) en overschrijft
  // nooit wat Nikki zelf invulde; wat Nikki zei of bevestigde is van haar. Geeft true als het veld is gezet.
  function talkField(d, key, value, size) {
    var guess = !!(size && size.bron === 'schatting');
    if (guess && d.origins[key] === 'mens') return false;
    setField(d, key, value, guess ? 'ai' : 'mens'); measure(d, key, size);
    return true;
  }
  // Marge, zekerheid en bron van een maat (alleen beheer). Na setField, want Nikki's eigen getal wist ze.
  function measure(d, key, info) {
    if (!F.BY[key] || F.BY[key].soort !== 'cm' || !info) return;
    d.maten = d.maten || {}; d.maten[key] = { marge: info.marge, zekerheid: info.zekerheid, bron: info.bron };
  }
  function aiRecord(d, now) {
    var sizes = d.maten && Object.keys(d.maten).length ? d.maten : null;
    var shown = (d.meldingen || []).concat(d.melding && d.melding.getoond ? [d.melding] : []);
    var chat = d.gesprek ? { bron: d.gesprek.link ? 'deellink' : 'geplakt', kern: (d.gesprek.kern || []).length } : null;
    if (!d.ai && !shown.length && !sizes && !chat) return d.ai;
    var out = Object.assign({}, d.ai || {});
    if (sizes) out.maten = sizes;
    // Alleen dat er een eigen Gemini-gesprek meeging en hoe; de tekst en de link blijven op het toestel.
    if (chat) out.gesprek = chat;
    // Alle getoonde soortmeldingen, ook eerdere, met wanneer Nikki ze zag, wegtikte en toch opsloeg.
    if (shown.length) out.soortmeldingen = shown.map(function (m) { return { soort: m.soort, getoond: m.getoond, weg: m.weg, opgeslagen: m.opgeslagen || now }; });
    return out;
  }
  // Eén hoofdfoto: die Nikki koos, anders de voorkant, anders de eerste foto die de boetiek in mag.
  function mainPhoto(d) {
    var open = d.photos.filter(function (p) { return !p.internal; });
    var chosen = open.filter(function (p) { return p.main && p.mainByHand; })[0] || open.filter(function (p) { return p.role === 'Voorkant'; })[0] || open[0] || null;
    d.photos.forEach(function (p) { p.main = p === chosen; });
    return chosen;
  }
  function removePhoto(d, photoId) {
    d.photos = d.photos.filter(function (p) { return p.id !== photoId; });
    var gone = d.hooks.filter(function (h) { return h.photo === photoId; }).map(function (h) { return h.id; });
    d.hooks = d.hooks.filter(function (h) { return h.photo !== photoId; });
    d.corrections = d.corrections.filter(function (c) { return gone.indexOf(c.ref) < 0; });
    d.dismissed = d.dismissed.filter(function (x) { return x.photo !== photoId; });
    mainPhoto(d);
  }
  // Wat bij opslaan naar de server gaat (save_garment_with_hooks). De foto van een haakje gaat mee als plek in
  // de lijst foto's; de server-adapter (app/api.js) zet daar de bestandsnaam van de opgeslagen foto voor in de plaats.
  function payload(d) {
    var index = {}; d.photos.forEach(function (p, i) { index[p.id] = i; });
    var hooks = [], messages = [], corrections = [], origins = {}, ids = {};
    d.hooks.forEach(function (h) {
      if (!h.naam || index[h.photo] === undefined || hooks.length >= MAX_HOOKS) return;
      ids[h.id] = true;
      var out = { id: h.id, photoIndex: index[h.photo], x: round4(h.x), y: round4(h.y), label: h.naam.slice(0, MAX_NAME), value: h.waarde.slice(0, MAX_VALUE), category: CATEGORIES.indexOf(h.categorie) >= 0 ? h.categorie : 'overig', origin: h.herkomst === 'mens' ? 'mens' : 'ai' };
      // Het onderdeel (knopen, voering, …) voor de kennisbank per onderdeel; zonder: de naam.
      var part = (h.onderdeel || h.naam).toLowerCase().trim().slice(0, 40).trim(); if (part) out.part = part;
      if (h.bevinding) out.finding = h.bevinding.slice(0, 1000);
      if (h.ai) out.ai = h.ai;
      hooks.push(out);
      // Wat Nikki's Gemini-gesprek over dit onderdeel zei: een AI-bericht bij het haakje (telt niet als leervoorbeeld).
      if (h.gesprek && h.gesprek.id && h.gesprek.uitleg) messages.push({ id: h.gesprek.id, hook: h.id, role: 'ai', body: (CHAT_PREFIX + h.gesprek.uitleg).slice(0, 2000), model: (d.gesprek && d.gesprek.model) || null });
      h.berichten.forEach(function (m) { messages.push({ id: m.id, hook: h.id, role: m.rol, body: m.tekst.slice(0, 2000), model: m.model || null }); });
      // Een haakje dat Nikki zelf zette is ook een les: de AI had het niet gezien.
      if (h.addId) corrections.push({ id: h.addId, hook: h.id, kind: 'toegevoegd', before: null, after: { naam: h.naam, waarde: h.waarde, x: round4(h.x), y: round4(h.y) } });
    });
    Object.keys(d.topics).forEach(function (key) {
      if (!F.BY[key]) return;
      d.topics[key].forEach(function (m) { messages.push({ id: m.id, topic: key, role: m.rol, body: m.tekst.slice(0, 2000), model: m.model || null }); });
    });
    // De kern van Nikki's Gemini-gesprek, als AI-berichten bij het stuk: voor de kennisbank later. Het blijft
    // herkomst 'ai' (het is wat een AI zei), dus het telt niet als leervoorbeeld. De volledige tekst blijft op het toestel.
    if (d.gesprek && d.gesprek.kern) d.gesprek.kern.forEach(function (k, i) {
      if (!d.gesprek.ids || !d.gesprek.ids[i]) return;
      messages.push({ id: d.gesprek.ids[i], topic: CHAT_TOPIC, role: 'ai', body: k.slice(0, 2000), model: d.gesprek.model || null });
    });
    d.corrections.forEach(function (c) {
      var field = String(c.ref).indexOf('veld:') === 0;
      corrections.push({ id: c.id, hook: field ? null : c.ref, kind: c.kind, before: c.before === undefined ? null : c.before, after: c.after === undefined ? null : c.after });
    });
    F.DEFS.forEach(function (def) { if (F.has(d.fields[def.key]) && d.origins[def.key]) origins[def.key] = d.origins[def.key]; });
    // Berichten van een opgeslagen stuk die dit scherm niet toont (bijvoorbeeld de kern van een eerder Gemini-gesprek):
    // ze gaan ongewijzigd mee terug, want opslaan vervangt alle berichten van het stuk.
    var seen = {}; messages.forEach(function (m) { seen[m.id] = true; });
    (d.bewaard || []).forEach(function (m) { if (!seen[m.id]) messages.unshift({ id: m.id, topic: m.topic, role: m.role, body: m.body, model: m.model || null }); });
    return { hooks: hooks, messages: messages.slice(-500), corrections: corrections.slice(-500), origins: origins };
  }
  // ---- Een opgeslagen stuk opnieuw openen (docs/haakjes-intake/README.md, "Haakjes in elk stuk") ----
  // saved: { id, photos: [{ id, hash, w, h, role, main, internal }], fields (I.fromRecord), origins (garment_private.field_origins),
  // hooks (rijen uit garment_hooks), messages (rijen uit hook_messages) }. Een gegeven zonder bekende herkomst is van Nikki:
  // zij voerde het eerder in. Een "Vermoedelijk …" van de AI wordt weer een gewoon voorstel met twijfel.
  function fromSaved(saved) {
    var d = draft(saved.id), byHash = {}, origins = saved.origins && typeof saved.origins === 'object' ? saved.origins : {};
    d.edit = true;
    d.photos = saved.photos.map(function (p) { byHash[p.hash] = p.id; return { id: p.id, path: p.path, w: p.w, h: p.h, role: p.role || 'Detail', roleByHand: true, internal: !!p.internal, main: !!p.main && !p.internal, mainByHand: !!p.main && !p.internal }; });
    F.DEFS.forEach(function (def) {
      var value = (saved.fields || {})[def.key];
      if (!F.has(value)) return;
      var origin = origins[def.key] === 'ai' ? 'ai' : 'mens';
      if (origin === 'ai' && typeof value === 'string' && /^Vermoedelijk /.test(value)) {
        var rest = value.slice(13); value = rest.charAt(0).toUpperCase() + rest.slice(1); d.twijfel.push(def.key);
      }
      d.fields[def.key] = value; d.origins[def.key] = origin;
    });
    // Uit het bewaarde AI-verslag: marge, zekerheid en bron van een geschatte maat die nog van de AI is (zo blijft
    // "±" zichtbaar en laat de regisseur hem staan), en de soortmeldingen die Nikki eerder zag (die geschiedenis blijft).
    var report = saved.ai && typeof saved.ai === 'object' ? saved.ai : {};
    if (report.maten && typeof report.maten === 'object') Object.keys(report.maten).forEach(function (k) {
      var m = report.maten[k];
      if (F.BY[k] && F.BY[k].soort === 'cm' && d.origins[k] === 'ai' && m && typeof m === 'object') d.maten[k] = { marge: m.marge, zekerheid: m.zekerheid, bron: m.bron };
    });
    if (Array.isArray(report.soortmeldingen)) d.meldingen = report.soortmeldingen.filter(function (m) { return m && F.MELDINGEN[m.soort]; }).map(function (m) { return { soort: m.soort, getoond: m.getoond || null, weg: m.weg || null, opgeslagen: m.opgeslagen || null }; }).slice(-10);
    var rows = (saved.messages || []).slice().sort(function (a, b) { return a.position - b.position; });
    var said = function (m) { var out = { id: m.id, rol: m.role === 'ai' ? 'ai' : 'mens', tekst: String(m.body) }; if (m.model) out.model = m.model; return out; };
    (saved.hooks || []).slice().sort(function (a, b) { return a.position - b.position; }).forEach(function (row) {
      var photo = byHash[row.photo]; if (!photo || d.hooks.length >= MAX_HOOKS) return;
      d.hooks.push({ id: row.id, addId: null, photo: photo, x: round4(Number(row.x)), y: round4(Number(row.y)), naam: line(row.label, MAX_NAME), waarde: line(row.value, MAX_VALUE),
        categorie: CATEGORIES.indexOf(row.category) >= 0 ? row.category : 'overig', onderdeel: row.part || '', herkomst: row.origin === 'mens' ? 'mens' : 'ai',
        bevinding: row.finding || '', ai: row.ai_original && typeof row.ai_original === 'object' ? row.ai_original : null,
        berichten: rows.filter(function (m) { return m.hook_id === row.id; }).map(said) });
      // De zin uit Nikki's Gemini-gesprek komt terug bij het haakje, niet als bericht in het gesprek.
      var hook = d.hooks[d.hooks.length - 1], note = hook.berichten.filter(function (m) { return m.rol === 'ai' && m.tekst.indexOf(CHAT_PREFIX) === 0; })[0];
      if (note) { hook.berichten.splice(hook.berichten.indexOf(note), 1); hook.gesprek = { id: note.id, uitleg: note.tekst.slice(CHAT_PREFIX.length), fragment: '' }; }
    });
    d.bewaard = [];
    rows.forEach(function (m) {
      if (m.hook_id) return;
      if (!F.BY[m.topic]) { d.bewaard.push({ id: m.id, topic: m.topic, role: m.role, body: m.body, model: m.model || null }); return; }
      var message = said(m); if (message.rol === 'ai' && message.tekst.indexOf(CHAT_PREFIX) === 0) message.bron = CHAT_TOPIC;
      (d.topics[m.topic] = d.topics[m.topic] || []).push(message);
    });
    mainPhoto(d);
    return d;
  }
  // Haakjes achteraf voor een opgeslagen stuk (functie add_ai_hooks): alleen de haakjes uit het antwoord van de
  // regisseur, als voorstel van de AI. De gegevens van het stuk blijven zoals Nikki ze opsloeg. hashes: per
  // verstuurde foto de bestandsnaam (inhoudshash) van de opgeslagen foto.
  function aiHooks(result, hashes) {
    var t = draft();
    t.photos = hashes.map(function (h) { return { id: h, w: 1, h: 1, role: 'Detail', internal: false, main: false, roleByHand: true }; });
    merge(t, { haakjes: result && result.haakjes }, hashes);
    return t.hooks.map(function (h) {
      var out = { id: h.id, photo: h.photo, x: h.x, y: h.y, label: h.naam, value: h.waarde, category: h.categorie, origin: 'ai', ai: h.ai };
      if (h.onderdeel) out.part = h.onderdeel;
      return out;
    });
  }
  root.GSFHaakjes.hooks = { CATEGORIES: CATEGORIES, MAX_HOOKS: MAX_HOOKS, uuid: uuid, draft: draft, find: find, onPhoto: onPhoto, add: add, edit: edit, touch: touch, remove: remove, tidy: tidy, say: say, recent: recent,
    finding: finding, setPart: setPart, setField: setField, merge: merge, mainPhoto: mainPhoto, removePhoto: removePhoto, payload: payload, fromSaved: fromSaved, aiHooks: aiHooks, aiRecord: aiRecord, measure: measure, talkField: talkField, setChat: setChat, CHAT_TOPIC: CHAT_TOPIC };
})(typeof window !== 'undefined' ? window : globalThis);
