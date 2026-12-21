// Haakjes-intake: het scherm. De foto staat groot in beeld, de AI (de regisseur) zet zodra er foto's zijn
// vanzelf haakjes en vult in wat hij kan zien, Nikki past aan. Een tik op een haakje of een gegeven opent het
// op één vaste plek onder de foto; daar kan ze ook een gesprek beginnen (de specialist, alleen op verzoek).
// Er is geen bevestigingsstap: opslaan kan zodra er niets meer nodig is. Alles blijft als concept op dit
// toestel tot ze opslaat; dan gaat het in één keer naar de server.
(function () {
  var I = window.GSFIntake, G = window.GSFHaakjes, L = G.layout, F = G.fields, H = G.hooks, store = G.store;
  var app = function () { return window.parent.NikkiApp; };
  var $ = function (id) { return document.getElementById(id); };
  var OPEN_KEY = 'gsf-haakjes-open', MAX_PHOTOS = 16, WAIT = 1200;
  var d = H.draft(), files = new Map(), urls = new Map(), small = new Map();
  var ui, lookTimer = 0, lookAbort = null, talkAbort = null, keepTimer = 0, photosChanged = false, generation = 0;
  function blank() { ui = { photo: null, open: null, looking: false, lookError: '', note: '', error: '', busy: false, talking: false, talkError: '', gezet: '', cannotKeep: false, reading: false, chatError: '' }; }
  blank();

  function el(tag, cls, text, attrs) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    if (attrs) Object.keys(attrs).forEach(function (k) { if (attrs[k] !== undefined && attrs[k] !== null) node.setAttribute(k, attrs[k]); });
    return node;
  }
  function button(cls, text, attrs, click) { var b = el('button', cls, text, attrs); b.type = 'button'; if (click) b.addEventListener('click', click); return b; }
  function learned() { try { var v = JSON.parse(localStorage.getItem('gsf-learned')); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } }
  // Een eigen woord van Nikki komt de volgende keer als keuze terug (dezelfde lijst als Nieuw stuk).
  function learn(key, value) {
    if (I.OWN.indexOf(key) < 0) return;
    var words = learned(), list = F.options(key, words);
    [].concat(value).forEach(function (w) { if (typeof w === 'string' && list.indexOf(w) < 0) (words[key] = words[key] || []).push(w); });
    try { localStorage.setItem('gsf-learned', JSON.stringify(words)); } catch (e) {}
  }
  function lists() {
    var words = learned(), out = {};
    ['materiaal', 'model', 'kleur', 'lengte', 'pasvorm', 'periode', 'bontsoort', 'bijzonderheden'].forEach(function (k) { out[k] = F.options(k, words); });
    return out;
  }
  function current() { return d.photos.filter(function (p) { return p.id === ui.photo; })[0] || d.photos[0] || null; }

  // ---- Concept bewaren (alleen op dit toestel) ----
  function keep(withPhotos) {
    d.at = Date.now(); if (withPhotos) photosChanged = true;
    clearTimeout(keepTimer); keepTimer = setTimeout(flush, 250);
  }
  function flush() {
    clearTimeout(keepTimer); keepTimer = 0;
    var id = d.id;
    // Een concept zonder foto's is leeg: dat bewaren we niet.
    if (!d.photos.length) return store.remove(id).catch(function () {});
    var list = photosChanged ? d.photos.map(function (p) { return { id: p.id, file: files.get(p.id) }; }) : undefined;
    photosChanged = false;
    return store.put(JSON.parse(JSON.stringify(d)), list).then(function () { ui.cannotKeep = false; try { localStorage.setItem(OPEN_KEY, id); } catch (e) {} },
      function () { ui.cannotKeep = true; if (list) photosChanged = true; });
  }
  function stop() {
    generation++; clearTimeout(lookTimer);
    if (lookAbort) lookAbort.abort(); if (talkAbort) talkAbort.abort();
    lookAbort = talkAbort = null;
  }
  function fresh() {
    stop(); urls.forEach(function (u) { URL.revokeObjectURL(u); });
    files = new Map(); urls = new Map(); small = new Map(); d = H.draft(); blank(); photosChanged = false;
    try { localStorage.removeItem(OPEN_KEY); } catch (e) {}
    renderAll();
  }
  function load(entry) {
    stop(); urls.forEach(function (u) { URL.revokeObjectURL(u); });
    files = new Map(); urls = new Map(); small = new Map(); blank(); photosChanged = false;
    d = Object.assign(H.draft(entry.id), entry.draft);
    entry.files.forEach(function (f) { if (f && f.file) { files.set(f.id, f.file); urls.set(f.id, URL.createObjectURL(f.file)); } });
    d.photos.filter(function (p) { return !files.has(p.id); }).forEach(function (p) { H.removePhoto(d, p.id); });
    H.tidy(d);
    try { localStorage.setItem(OPEN_KEY, d.id); } catch (e) {}
    // Een opgeslagen stuk dat Nikki aan het bewerken was: opslaan gaat verder vanaf de versie die ze opende.
    if (d.edit && Number.isInteger(d.version) && app().restoreEditVersion) app().restoreEditVersion(d.id, d.version);
    // Was het kijken onderbroken (pagina gesloten), dan kijkt de regisseur alsnog.
    if (d.photos.length && !d.ai && !d.hooks.length) schedule();
    renderAll();
  }

  // ---- Foto's ----
  function addFiles(list) {
    var picked = Array.prototype.slice.call(list, 0, Math.max(0, MAX_PHOTOS - d.photos.length)), gen = generation, failed = '';
    if (!picked.length) { if (list.length) { ui.note = 'Een stuk heeft hoogstens ' + MAX_PHOTOS + ' foto’s.'; renderNote(); } return Promise.resolve(); }
    ui.note = 'Foto’s klaarzetten…'; ui.error = ''; renderNote(); $('empty-error').textContent = '';
    var one = function (file) {
      return app().prepareImage(file).then(function (ready) {
        return createImageBitmap(ready).then(function (bitmap) {
          var photo = { id: H.uuid(), w: bitmap.width, h: bitmap.height, role: 'Detail', internal: false, main: false };
          bitmap.close(); if (gen !== generation) return;
          files.set(photo.id, ready); urls.set(photo.id, URL.createObjectURL(ready)); d.photos.push(photo);
        });
      }).catch(function (error) { failed = error && error.message || 'Een foto kon niet worden gelezen.'; });
    };
    return picked.reduce(function (chain, file) { return chain.then(function () { return one(file); }); }, Promise.resolve()).then(function () {
      if (gen !== generation) return;
      ui.note = ''; ui.error = failed; $('empty-error').textContent = d.photos.length ? '' : failed;
      if (!d.photos.length) { renderAll(); return; }
      H.mainPhoto(d); if (!current() || !ui.photo) ui.photo = d.photos[0].id;
      keep(true); schedule(); renderAll();
    });
  }
  // De kleinere kopie die naar de regisseur gaat (1024 px is genoeg om te kijken; de opgeslagen foto blijft scherp).
  function smallOf(photo) {
    if (!small.has(photo.id)) {
      var scale = Math.min(1, 1024 / Math.max(photo.w, photo.h));
      small.set(photo.id, app().prepareImage(files.get(photo.id), 1024).then(function (file) { return { file: file, w: Math.max(1, Math.round(photo.w * scale)), h: Math.max(1, Math.round(photo.h * scale)) }; }));
    }
    return small.get(photo.id);
  }

  // ---- De regisseur: start vanzelf, kort nadat de laatste foto erbij kwam ----
  function schedule() { clearTimeout(lookTimer); ui.looking = true; ui.lookError = ''; lookTimer = setTimeout(look, WAIT); }
  function look() {
    clearTimeout(lookTimer); if (lookAbort) lookAbort.abort();
    if (!d.photos.length) { ui.looking = false; renderNote(); return; }
    var gen = generation, ids = d.photos.map(function (p) { return p.id; }), control = lookAbort = new AbortController();
    ui.looking = true; ui.lookError = ''; renderNote();
    Promise.all(d.photos.map(smallOf)).then(function (list) {
      return app().regisseur({ files: list.map(function (x) { return x.file; }), sizes: list.map(function (x) { return { w: x.w, h: x.h }; }),
        internal: d.photos.map(function (p) { return !!p.internal; }), lists: lists(), gesprek: d.gesprek ? d.gesprek.tekst : '' }, control.signal);
    }).then(function (result) {
      if (gen !== generation || control.signal.aborted) return;
      H.merge(d, result, ids);
      if (ui.open && ui.open.hook && !H.find(d, ui.open.hook)) ui.open = null;
    }).catch(function (error) {
      if (gen !== generation || control.signal.aborted) return;
      ui.lookError = (error && error.message) || 'Meekijken lukte niet.';
    }).finally(function () {
      if (lookAbort !== control) return;
      lookAbort = null; ui.looking = false; keep();
      // Wie net aan het typen is, wordt niet onderbroken: de balk blijft staan.
      renderAll(($('bar').contains(document.activeElement) || $('pop').contains(document.activeElement)) && !!ui.open);
    });
  }

  // ---- Gesprek met de specialist: alleen als Nikki erom vraagt ----
  function base64(blob) {
    return new Promise(function (resolve, reject) { var r = new FileReader(); r.onerror = function () { reject(Error('Foto onleesbaar.')); }; r.onload = function () { resolve(String(r.result).split(',')[1]); }; r.readAsDataURL(blob); });
  }
  function cropOf(hook) {
    var photo = d.photos.filter(function (p) { return p.id === hook.photo; })[0]; if (!photo) return Promise.resolve(null);
    var c = L.crop(hook.x, hook.y, photo.w, photo.h, 0.4);
    // Getekend raampje: precies dat stuk, met een randje erom.
    if (hook.vak) { var pad = 0.04, vx = Math.max(0, hook.vak.x - pad), vy = Math.max(0, hook.vak.y - pad); c = { x: Math.round(vx * photo.w), y: Math.round(vy * photo.h), w: Math.max(1, Math.round(Math.min(1 - vx, hook.vak.w + 2 * pad) * photo.w)), h: Math.max(1, Math.round(Math.min(1 - vy, hook.vak.h + 2 * pad) * photo.h)) }; }
    return createImageBitmap(files.get(photo.id), c.x, c.y, c.w, c.h).then(function (bitmap) {
      var scale = Math.min(1, 768 / Math.max(c.w, c.h)), canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(c.w * scale)); canvas.height = Math.max(1, Math.round(c.h * scale));
      canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
      return new Promise(function (resolve) { canvas.toBlob(resolve, 'image/jpeg', 0.85); });
    }).then(base64).then(function (data) { return { mimeType: 'image/jpeg', data: data }; });
  }
  function piece() {
    var velden = {};
    ['bont', 'materiaal', 'bontsoort', 'model', 'kleur', 'lengte', 'pasvorm', 'periode', 'merk', 'bijzonderheden', 'titel'].forEach(function (k) { if (F.has(d.fields[k])) velden[k] = d.fields[k]; });
    return { soort: d.soort, velden: velden, haakjes: d.hooks.filter(function (h) { return h.naam; }).map(function (h) { return { naam: h.naam, waarde: h.waarde }; }) };
  }
  // text: wat Nikki zegt; leeg bij een haakje = "Wat zie je?" (de specialist begint).
  function converse(kind, ref, text) {
    if (ui.talking) return;
    var gen = generation, hook = kind === 'hook' ? H.find(d, ref) : null;
    if (kind === 'hook' && !hook) return;
    var list = hook ? hook.berichten : (d.topics[ref] = d.topics[ref] || []);
    if (hook) H.touch(d, ref);
    if (text) H.say(list, 'mens', text);
    ui.talking = true; ui.talkError = ''; ui.gezet = ''; keep(); renderAll();
    var control = talkAbort = new AbortController();
    var subject = hook ? { soort: 'haakje', naam: hook.naam || 'Haakje', waarde: hook.waarde, categorie: hook.categorie, onderdeel: hook.onderdeel || '', herkomst: hook.ai ? 'ai' : 'mens' } : { soort: 'veld', veld: F.topic(ref) };
    Promise.resolve(hook ? cropOf(hook).catch(function () { return null; }) : null).then(function (crop) {
      var talk = { onderwerp: subject, uitsnede: crop, stuk: piece(), berichten: H.recent(list), lists: lists() };
      // Wat Nikki's eigen Gemini-gesprek over dit onderdeel zei, gaat mee naar de specialist.
      if (hook && hook.gesprek && hook.gesprek.fragment) talk.gesprek = hook.gesprek.fragment;
      return app().talk(talk, control.signal);
    }).then(function (answer) {
      if (gen !== generation || control.signal.aborted) return;
      H.say(list, 'ai', answer.antwoord, answer.model);
      var got = F.fromTalk(answer.velden), sizes = F.fromTalkMaten(answer.maten), set = [];
      Object.keys(got).forEach(function (k) {
        if (!H.talkField(d, k, got[k], sizes[k])) return;
        set.push(F.BY[k].label + ' ' + F.show(k, got[k]) + (sizes[k] && sizes[k].marge ? ' ±' + String(sizes[k].marge).replace('.', ',') : ''));
      });
      var now = hook && H.find(d, ref); if (hook && !now) return; if (hook) { if (answer.naam && !now.naam) { H.edit(d, ref, { naam: answer.naam }); var n = $('h-naam'); if (n && !n.value) n.value = answer.naam; } H.setPart(d, ref, answer.onderdeel); if (answer.bevinding) H.finding(d, ref, answer.bevinding); if (answer.waarde) H.edit(d, ref, { waarde: answer.waarde }); }
      ui.gezet = set.length ? 'Ingevuld: ' + set.join(', ') : '';
    }).catch(function (error) {
      if (gen !== generation || control.signal.aborted) return;
      ui.talkError = (error && error.message) || 'Het gesprek lukte niet. Probeer het opnieuw.';
    }).finally(function () {
      if (talkAbort !== control) return;
      talkAbort = null; ui.talking = false; keep(); renderAll();
      var say = $('say'); if (say) say.focus({ preventScroll: true });
    });
  }

  // ---- Tekenen ----
  function geometry() {
    var stage = $('stage'), photo = current(), w = stage.clientWidth, h = stage.clientHeight, mode = L.mode(w);
    var gutter = mode === 'zij' ? Math.min(240, Math.round(w * 0.26)) : 0;
    return { mode: mode, gutter: gutter, w: w, h: h, box: photo ? L.fit(w, h, photo.w / photo.h, gutter) : { x: 0, y: 0, w: 0, h: 0 } };
  }
  function hookText(h) { return (h.naam || 'Nieuw haakje') + (h.waarde ? ': ' + h.waarde : '') + (h.herkomst === 'ai' ? ' (voorstel, nog niet bekeken)' : ''); }
  function renderStage() {
    var photo = current(); if (!photo) return;
    var g = geometry(), img = $('photo'), src = urls.get(photo.id), hooks = H.onPhoto(d, photo.id), openId = ui.open && ui.open.hook;
    $('app').dataset.mode = g.mode;
    if (img.getAttribute('src') !== src) img.src = src;
    img.alt = 'Foto: ' + photo.role;
    img.style.left = g.box.x + 'px'; img.style.top = g.box.y + 'px'; img.style.width = g.box.w + 'px'; img.style.height = g.box.h + 'px';
    var dots = $('dots'); dots.textContent = '';
    L.dots(hooks, g.box).forEach(function (p) {
      var hook = H.find(d, p.id), b = button('dot', null, { 'data-hook': p.id, 'data-origin': hook.herkomst, 'aria-label': hookText(hook), 'aria-pressed': String(p.id === openId) },
        function (event) { event.stopPropagation(); openHook(p.id); });
      b.style.left = p.x + 'px'; b.style.top = p.y + 'px'; dots.append(b);
    });
    var labels = $('labels'), lines = $('lines'); labels.textContent = ''; lines.textContent = '';
    if (g.mode !== 'zij') return;
    labels.style.setProperty('--gutter', Math.max(120, g.box.x - 22) + 'px');
    L.sides(hooks.filter(function (h) { return h.naam; }), g.box, { stageH: g.h, labelH: 48, gap: 6 }).forEach(function (l) {
      var hook = H.find(d, l.id), b = button('label', null, { 'data-hook': l.id, 'data-side': l.side, 'data-origin': hook.herkomst, 'aria-pressed': String(l.id === openId), tabindex: '-1', 'aria-hidden': 'true' },
        function (event) { event.stopPropagation(); openHook(l.id); });
      b.append(el('b', null, hook.naam)); if (hook.waarde) b.append(el('small', null, hook.waarde));
      b.style.top = l.ly + 'px';
      if (l.side === 'links') b.style.right = (g.w - l.lx) + 'px'; else b.style.left = l.lx + 'px';
      labels.append(b);
      var line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', l.lx); line.setAttribute('y1', l.ly); line.setAttribute('x2', l.px); line.setAttribute('y2', l.py); lines.append(line);
    });
  }
  function renderThumbs() {
    var box = $('thumbs'), tools = []; box.textContent = '';
    d.photos.forEach(function (p, i) {
      var active = p === current();
      var b = button('thumb', null, { 'data-photo': p.id, 'data-internal': String(!!p.internal), 'aria-pressed': String(active),
        'aria-label': 'Foto ' + (i + 1) + ': ' + p.role + (p.main ? ', hoofdfoto' : '') + (p.internal ? ', alleen voor controle' : '') + (active ? '. Tik nog eens voor de instellingen van deze foto' : '') }, function () {
        // Wisselen tussen de echte foto's (voorkant, achterkant, details); nog een tik opent de foto zelf.
        H.tidy(d); ui.open = active ? { photo: true } : null; ui.photo = p.id; renderAll();
      });
      var img = el('img'); img.alt = ''; img.src = urls.get(p.id); b.append(img); box.append(b);
    });
    if (d.photos.length < MAX_PHOTOS) {
      var more = button('more', null, { id: 'more', 'aria-label': 'Foto’s toevoegen', title: 'Foto’s toevoegen' }, function () { $('file').click(); });
      more.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
      tools.push(more);
    }
    // Nikki's eigen gesprek met Gemini over dit stuk: een deellink of de tekst (docs/haakjes-intake/GEMINI-GESPREK.md).
    var talk = button('more', null, { id: 'gesprek', 'data-has': String(!!d.gesprek), 'aria-pressed': String(!!(ui.open && ui.open.gesprek)),
      'aria-label': d.gesprek ? 'Gesprek met Gemini bekijken' : 'Gesprek met Gemini toevoegen', title: 'Gesprek met Gemini' }, function () { openChat(); });
    talk.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="' + (d.gesprek ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>';
    tools.push(talk);
    // Toevoegen en het Gemini-gesprek staan vooraan: bij veel foto's vallen ze anders buiten beeld (Martijn, 21 december 2026).
    tools.reverse().forEach(function (t) { box.prepend(t); });
  }
  function renderNote() {
    var note = $('note'); note.textContent = ''; delete note.dataset.kind;
    if (ui.busy || ui.note) { note.textContent = ui.note || 'Opslaan…'; return; }
    if (ui.error) { note.dataset.kind = 'fout'; note.textContent = ui.error; return; }
    if (ui.looking) { note.dataset.kind = 'kijkt'; note.textContent = 'Ik kijk mee…'; return; }
    if (ui.lookError) {
      note.dataset.kind = 'fout'; note.append(el('span', null, ui.lookError + ' Je kunt zelf haakjes zetten.'), button('link', 'Opnieuw kijken', { id: 'again' }, look)); return;
    }
    // Een mogelijk beschermde of verboden soort: een vaste tekst met de mogelijke gevolgen. Blokkeert niets.
    if (d.melding && !d.melding.weg && F.MELDINGEN[d.melding.soort]) {
      if (!d.melding.getoond) { d.melding.getoond = Date.now(); keep(); }
      note.dataset.kind = 'melding';
      note.append(el('span', null, F.MELDINGEN[d.melding.soort]), button('ic', null, { id: 'melding-weg', 'aria-label': 'Melding sluiten' }, function () { d.melding.weg = Date.now(); keep(); renderNote(); }));
      note.lastChild.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      return;
    }
    if (d.warnings && d.warnings[0]) note.textContent = d.warnings[0];
  }
  function renderTop() {
    var named = Object.keys(d.fields).length > 0, has = d.photos.length > 0;
    $('name').textContent = named ? F.title(d.fields) || 'Nieuw stuk' : 'Nieuw stuk';
    $('discard').hidden = $('save').hidden = !has;
    $('save').disabled = ui.busy; $('save').dataset.ready = String(F.missing(d.fields, d.photos).length === 0);
    $('app').dataset.state = has ? 'stuk' : 'leeg'; $('empty').hidden = has; $('work').hidden = !has;
  }
  function renderPills() {
    var box = $('pills'), openKey = ui.open && ui.open.field; box.textContent = '';
    var groups = { nodig: [], ai: [], mens: [], leeg: [] };
    if (!d.photos.some(function (p) { return !p.internal; })) groups.nodig.push(button('pill', null, { 'data-field': 'fotos', 'data-state': 'nodig' }, function () { ui.open = { photo: true }; renderAll(); }));
    if (groups.nodig[0]) groups.nodig[0].append(el('span', 'k', 'Foto voor de boetiek'));
    F.active(d.fields).forEach(function (def) {
      var key = def.key, value = key === 'titel' ? F.title(d.fields) : d.fields[key], has = F.has(value);
      var state = has ? (d.origins[key] === 'mens' ? 'mens' : 'ai') : def.nodig ? 'nodig' : 'leeg';
      var size = (d.maten || {})[key], text = F.show(key, value) + (has && size && size.marge ? ' ±' + String(size.marge).replace('.', ',') : ''), doubt = state === 'ai' && (d.twijfel || []).indexOf(key) >= 0;
      var pill = button('pill', null, { 'data-field': key, 'data-state': state, 'data-twijfel': String(doubt), 'aria-pressed': String(key === openKey),
        'aria-label': def.label + (has ? ': ' + text : '') + (state === 'nodig' ? ', nog nodig' : doubt ? ', voorstel, de AI twijfelt' : state === 'ai' ? ', voorstel, nog niet bekeken' : '') }, function () { openField(key); });
      pill.append(el('span', 'k', def.label)); if (has) pill.append(el('span', 'v', text.length > 60 ? text.slice(0, 57) + '…' : text));
      // Twijfel van de AI is zichtbaar als een vraagteken, zonder woorden (docs/AI-SAMENWERKING.md).
      if (doubt) pill.append(el('span', 'twijfel', '?', { 'aria-hidden': 'true' }));
      groups[state].push(pill);
    });
    if (groups.nodig.length) box.append(el('h2', null, 'Nog nodig'));
    groups.nodig.forEach(function (p) { box.append(p); });
    if (groups.nodig.length && (groups.ai.length || groups.mens.length || groups.leeg.length)) box.append(el('h2', null, 'Gegevens'));
    groups.ai.concat(groups.mens, groups.leeg).forEach(function (p) { box.append(p); });
  }
  function chat(list) {
    var box = el('div', 'chat', null, { id: 'chat', 'aria-live': 'polite' });
    list.forEach(function (m) { box.append(el('p', m.rol, m.tekst)); });
    if (ui.gezet) box.append(el('p', 'gezet', ui.gezet));
    if (ui.talking) box.append(el('p', 'wacht', '…', { 'aria-label': 'Even denken' }));
    if (ui.talkError) box.append(el('p', 'error', ui.talkError, { role: 'alert' }));
    setTimeout(function () { box.scrollTop = box.scrollHeight; });
    return box;
  }
  function sayRow(placeholder, value, attrs) {
    var row = el('div', 'row'), input = el('input', null, null, Object.assign({ id: 'say', type: 'text', placeholder: placeholder, 'aria-label': placeholder, autocomplete: 'off', enterkeyhint: 'send' }, attrs || {}));
    input.value = value || ''; var send = el('button', 'btn', 'Stuur', { id: 'send' }); send.type = 'submit'; send.disabled = ui.talking;
    row.append(input, send); return row;
  }
  // Het kaartje van een haakje (Martijn, 21 december 2026): zoals een zwevend kaartje in Google Maps.
  // Enter stuurt een vraag, klik ernaast of Esc sluit en bewaart, de prullenbak verwijdert het haakje.
  function hookEditor(hook) {
    var form = el('form', 'edit', null, { id: 'hook-edit', novalidate: '' });
    var row = el('div', 'row'), naam = el('input', 'short', null, { id: 'h-naam', type: 'text', maxlength: '60', placeholder: 'Naam', 'aria-label': 'Naam van het haakje', autocomplete: 'off', enterkeyhint: 'done' }),
      waarde = el('input', null, null, { id: 'h-waarde', type: 'text', maxlength: '200', placeholder: 'Wat is het?', 'aria-label': 'Wat is het?', autocomplete: 'off', enterkeyhint: 'done' });
    naam.value = hook.naam; waarde.value = hook.waarde;
    var changed = function () { H.edit(d, hook.id, { naam: naam.value, waarde: waarde.value }); keep(); renderStage(); var t = $('h-titel'); if (t) t.textContent = naam.value || 'Nieuw haakje'; };
    naam.addEventListener('input', changed); waarde.addEventListener('input', changed);
    [naam, waarde].forEach(function (input) { input.addEventListener('keydown', function (event) { if (event.key === 'Enter') { event.preventDefault(); close(); } }); });
    var del = button('ic', null, { id: 'h-del', 'aria-label': 'Haakje verwijderen', title: 'Haakje verwijderen' }, function () { H.remove(d, hook.id); ui.open = null; keep(); renderAll(); });
    del.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>';
    var shut = button('ic', null, { id: 'h-close', 'aria-label': 'Sluiten', title: 'Sluiten' }, close);
    shut.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    var head = el('div', 'head'); head.append(el('h2', null, hook.naam || 'Nieuw haakje', { id: 'h-titel' }), del, shut); form.append(head);
    row.append(naam, waarde); form.append(row);
    if (hook.gesprek && hook.gesprek.uitleg) form.append(el('p', 'finding', 'Uit je Gemini-gesprek: ' + hook.gesprek.uitleg, { id: 'h-gesprek' }));
    if (hook.bevinding) form.append(el('p', 'finding', hook.bevinding));
    form.append(chat(hook.berichten));
    var say = el('input', null, null, { id: 'say', type: 'text', placeholder: 'Vraag of vertel iets…', 'aria-label': 'Vraag of vertel iets', autocomplete: 'off', enterkeyhint: 'send' });
    say.disabled = ui.talking; form.append(say);
    // De specialist kijkt pas als Nikki erom vraagt (bij een nieuw haakje gebeurt dat vanzelf).
    if (!hook.berichten.length && !ui.talking) { var tools = el('div', 'row'); tools.append(button('btn', 'Wat zie je?', { id: 'h-ask' }, function () { converse('hook', hook.id, ''); })); form.append(tools); }
    form.addEventListener('submit', function (event) {
      event.preventDefault(); var text = say.value.trim();
      if (!text) { close(); return; }
      say.value = ''; converse('hook', hook.id, text);
    });
    say.addEventListener('keydown', function (event) { if (event.key === 'Enter') { event.preventDefault(); form.requestSubmit(); } });
    return form;
  }
  function fieldEditor(def) {
    var key = def.key, value = d.fields[key], words = learned(), form = el('form', 'edit', null, { id: 'field-edit', novalidate: '', 'data-field': key });
    form.append(el('h2', null, def.label));
    var set = function (next, stay) {
      H.setField(d, key, next, 'mens'); ui.gezet = ''; keep();
      if (stay) renderAll(); else close();
    };
    if (def.soort === 'keuze' || def.soort === 'lijst' || def.soort === 'meer') {
      var chips = el('div', 'chips'), options = F.options(key, words), many = def.soort === 'meer', chosen = many ? (Array.isArray(value) ? value : []) : [value];
      // Wat al gekozen is maar niet in de lijst staat (een eigen woord, of een voorstel van de AI) staat er ook bij.
      chosen.forEach(function (v) { if (F.has(v) && options.indexOf(v) < 0) options = [v].concat(options); });
      options.forEach(function (option) {
        var on = chosen.indexOf(option) >= 0, chip = button('chip', null, { 'data-value': option, 'aria-pressed': String(on) }, function () {
          if (many) set(on ? chosen.filter(function (v) { return v !== option; }) : chosen.concat([option]), true);
          else set(option);
        });
        chip.append(el('b', null, option));
        if (on && d.origins[key] === 'ai') chip.dataset.origin = 'ai';
        chips.append(chip);
      });
      form.append(chips);
    }
    form.append(chat(d.topics[key] || []));
    var number = def.soort === 'euro' || def.soort === 'cm';
    if (def.soort === 'lang') {
      var area = el('textarea', null, null, { id: 'say', 'aria-label': def.label, maxlength: '4000' }); area.value = F.has(value) ? value : '';
      form.append(area);
    } else {
      var start = def.soort === 'tekst' ? F.title(d.fields) : number && F.has(value) ? String(value).replace('.', ',') : '';
      form.append(sayRow(def.soort === 'euro' ? 'Bedrag in euro, of een vraag' : def.soort === 'cm' ? 'In cm, of een vraag' : def.soort === 'tekst' ? def.label : 'Eigen woord, of een vraag', start, number ? { inputmode: 'text' } : null));
    }
    var tools = el('div', 'row end');
    if (F.has(value)) tools.append(button('btn', 'Wissen', { id: 'f-clear', 'aria-label': def.label + ' wissen' }, function () { set(def.soort === 'meer' ? [] : undefined); }));
    tools.append(el('span', 'spacer'));
    var done = el('button', 'btn main', 'Klaar', { id: 'done' }); done.type = def.soort === 'lang' || def.soort === 'tekst' ? 'submit' : 'button';
    if (done.type === 'button') done.addEventListener('click', function () { var say = $('say'); if (say && say.value.trim() && F.parse(key, say.value, words) !== undefined) form.requestSubmit(); else close(); });
    tools.append(done); form.append(tools);
    form.addEventListener('submit', function (event) {
      event.preventDefault(); var say = $('say'), text = say.value.trim();
      if (def.soort === 'lang' || def.soort === 'tekst') { if (text !== (F.has(value) ? String(value) : def.soort === 'tekst' ? F.title(d.fields) : '')) set(text || undefined); else close(); return; }
      if (!text) { close(); return; }
      var parsed = F.parse(key, text, words);
      if (parsed === undefined) { say.value = ''; converse('field', key, text); return; }
      if (def.soort === 'meer') { var all = (Array.isArray(value) ? value : []).concat(parsed.filter(function (v) { return (value || []).indexOf(v) < 0; })); learn(key, parsed); set(all, true); return; }
      learn(key, parsed); set(parsed);
    });
    return form;
  }
  // Plak een deellink of de tekst van een gesprek met Gemini. Een link leest de server (functie gesprek);
  // de tekst blijft alleen op dit toestel. Daarna kijkt de regisseur opnieuw, nu met het gesprek erbij.
  var SHARE = /^https:\/\/(gemini\.google\.com\/share\/|g\.co\/gemini\/share\/)[A-Za-z0-9_-]+\/?(\?\S*)?$/;
  function chatEditor() {
    var form = el('form', 'edit', null, { id: 'chat-edit', novalidate: '' }), g = d.gesprek, shown = g ? g.link || g.tekst : '';
    form.append(el('h2', null, 'Gesprek met Gemini'));
    var area = el('textarea', null, null, { id: 'g-tekst', 'aria-label': 'Deellink of tekst van je gesprek met Gemini', placeholder: 'Plak de deellink of de tekst van je gesprek', maxlength: '30000' });
    area.value = shown; form.append(area);
    if (g && g.kern && g.kern.length) {
      var kern = el('ul', 'kern', null, { id: 'g-kern', 'aria-label': 'Wat ik uit het gesprek haalde' });
      g.kern.forEach(function (k) { kern.append(el('li', null, k)); }); form.append(kern);
    }
    if (ui.reading) form.append(el('p', 'finding', 'Gesprek lezen…', { role: 'status' }));
    if (ui.chatError) form.append(el('p', 'error', ui.chatError, { role: 'alert' }));
    var tools = el('div', 'row end');
    if (g) tools.append(button('btn', 'Weg', { id: 'g-del', 'aria-label': 'Gesprek weghalen' }, function () { useChat('', ''); }));
    tools.append(el('span', 'spacer'));
    var done = el('button', 'btn main', 'Klaar', { id: 'done' }); done.type = 'submit'; done.disabled = ui.reading; tools.append(done);
    form.append(tools);
    form.addEventListener('submit', function (event) {
      event.preventDefault(); if (ui.reading) return;
      var text = area.value.trim();
      if (text === shown) { close(); return; }
      if (!SHARE.test(text)) { useChat(text, ''); return; }
      var gen = generation; ui.reading = true; ui.chatError = ''; renderBar();
      app().readShare(text).then(function (answer) {
        if (gen !== generation) return;
        ui.reading = false; useChat(answer.tekst, text);
      }).catch(function (error) {
        if (gen !== generation) return;
        ui.reading = false; ui.chatError = (error && error.message) || 'Deze link kon ik niet lezen. Je kunt de tekst ook plakken.'; renderBar();
        var a = $('g-tekst'); if (a) a.value = text;
      });
    });
    return form;
  }
  function useChat(text, link) {
    var before = d.gesprek ? d.gesprek.tekst : '';
    H.setChat(d, text, link); ui.chatError = ''; ui.open = null;
    if ((d.gesprek ? d.gesprek.tekst : '') !== before && d.photos.length) schedule();
    keep(); renderAll();
  }
  function photoEditor(photo) {
    var form = el('form', 'edit', null, { id: 'photo-edit', novalidate: '' }), row = el('div', 'row'), role = el('select', null, null, { id: 'p-role', 'aria-label': 'Wat staat er op deze foto?' });
    form.append(el('h2', null, 'Deze foto'));
    I.ROLES.forEach(function (r) { var o = el('option', null, r); o.value = r; o.selected = r === photo.role; role.append(o); });
    role.addEventListener('change', function () { photo.role = role.value; photo.roleByHand = true; H.mainPhoto(d); keep(); renderThumbs(); renderStage(); });
    row.append(role); form.append(row);
    var tools = el('div', 'row end');
    var main = button('btn', 'Hoofdfoto', { id: 'p-main', 'aria-pressed': String(!!photo.main) }, function () {
      d.photos.forEach(function (p) { p.mainByHand = false; p.main = false; }); photo.main = photo.mainByHand = true; H.mainPhoto(d); keep(); renderAll();
    });
    main.disabled = !!photo.internal;
    tools.append(main, button('btn', 'Alleen voor controle', { id: 'p-internal', 'aria-pressed': String(!!photo.internal), title: 'Deze foto komt niet in de boetiek' }, function () {
      photo.internal = !photo.internal; H.mainPhoto(d); keep(); renderAll();
    }), button('btn', 'Verwijderen', { id: 'p-del', 'aria-label': 'Foto verwijderen' }, function () {
      H.removePhoto(d, photo.id); var u = urls.get(photo.id); if (u) URL.revokeObjectURL(u);
      files.delete(photo.id); urls.delete(photo.id); small.delete(photo.id); ui.open = null; ui.photo = d.photos[0] ? d.photos[0].id : null;
      if (!d.photos.length) { stop(); ui.looking = false; }
      keep(true); renderAll();
    }), el('span', 'spacer'), button('btn main', 'Klaar', { id: 'done' }, close));
    form.append(tools);
    form.addEventListener('submit', function (event) { event.preventDefault(); close(); });
    return form;
  }
  // De kaart van een open haakje staat naast zijn punt: op een breed scherm aan de kant met de meeste ruimte,
  // op een telefoon onder het punt (of erboven als het punt laag zit). Altijd binnen het podium.
  function placePop(hook) {
    var pop = $('pop'), g = geometry(), p = L.toStage(hook.x, hook.y, g.box), w = pop.offsetWidth, h = pop.offsetHeight, m = 8, left, top;
    if (g.w - 2 * m >= w * 2 || g.mode === 'zij') {
      left = p.x < g.w / 2 ? p.x + 28 : p.x - 28 - w;
      top = p.y - 40;
    } else {
      left = (g.w - w) / 2;
      top = p.y < g.h / 2 ? p.y + 28 : p.y - 28 - h;
    }
    pop.style.left = Math.round(Math.max(m, Math.min(left, g.w - w - m))) + 'px';
    pop.style.top = Math.round(Math.max(m, Math.min(top, g.h - h - m))) + 'px';
  }
  function renderBar() {
    var bar = $('bar'), pop = $('pop'), photo = current(); bar.textContent = ''; pop.textContent = ''; pop.hidden = true; if (!photo) return;
    var hook = ui.open && ui.open.hook && H.find(d, ui.open.hook), def = ui.open && ui.open.field && F.BY[ui.open.field];
    if (hook && hook.photo !== photo.id) { ui.open = null; hook = null; }
    if (hook) { pop.append(hookEditor(hook)); pop.hidden = false; placePop(hook); }
    else if (def) { bar.append(fieldEditor(def)); return; }
    if (ui.open && ui.open.photo) { bar.append(photoEditor(photo)); return; }
    if (ui.open && ui.open.gesprek) { bar.append(chatEditor()); return; }
    if (!hook) ui.open = null;
    // Niets open: de haakjes van deze foto op een rij, zodat het label ook zonder mikken te openen is.
    var chips = el('div', 'chips', null, { id: 'hook-list' });
    H.onPhoto(d, photo.id).filter(function (h) { return h.naam; }).forEach(function (h) {
      var chip = button('chip', null, { 'data-hook': h.id, 'data-origin': h.herkomst, 'aria-label': hookText(h) }, function () { openHook(h.id); });
      chip.append(el('b', null, h.naam)); if (h.waarde) chip.append(el('small', null, h.waarde)); chips.append(chip);
    });
    if (!chips.children.length && !ui.looking) chips.append(el('p', 'hint', 'Tik op de foto om een haakje te zetten.'));
    bar.append(chips);
  }
  function renderAll(keepBar) { renderTop(); if (!d.photos.length) return; renderStage(); renderThumbs(); renderNote(); if (!keepBar) renderBar(); renderPills(); }

  // ---- Bediening ----
  function openHook(id, isNew) {
    if (ui.busy) return;
    H.tidy(d, id); ui.open = { hook: id }; ui.gezet = ''; ui.talkError = ''; renderAll();
    // Een nieuw haakje van Nikki: de specialist kijkt meteen wat het is en stelt een naam voor (Martijn, 21 december 2026).
    if (isNew) { if (!ui.talking) converse('hook', id, ''); var input = $('h-naam'); if (input) input.focus({ preventScroll: true }); }
  }
  function openField(key) {
    if (ui.busy) return;
    H.tidy(d); ui.gezet = ''; ui.talkError = '';
    ui.open = ui.open && ui.open.field === key ? null : { field: key }; renderAll();
    var bar = $('bar'); if (ui.open && bar.scrollIntoView) bar.scrollIntoView({ block: 'nearest' });
    var say = $('say'), def = F.BY[key]; if (ui.open && say && (def.soort === 'euro' || def.soort === 'cm')) say.focus({ preventScroll: true });
  }
  function openChat() {
    if (ui.busy) return;
    H.tidy(d); ui.chatError = ''; ui.open = ui.open && ui.open.gesprek ? null : { gesprek: true }; renderAll();
    var area = $('g-tekst'); if (area && !area.value) area.focus({ preventScroll: true });
  }
  function close() { H.tidy(d); ui.open = null; ui.gezet = ''; ui.talkError = ''; keep(); renderAll(); }
  // Slepen met de muis of pen: een nieuw punt waar je loslaat, of een bestaand punt verplaatsen. Op een telefoon
  // blijft vegen over de foto scrollen; daar zet een tik het punt.
  var drag = null, dragged = false;
  $('stage').addEventListener('pointerdown', function (event) {
    var photo = current(); if (!photo || ui.busy || event.pointerType === 'touch' || event.button !== 0 || $('pop').contains(event.target)) return;
    var rect = $('stage').getBoundingClientRect(), g = geometry(), px = event.clientX - rect.left, py = event.clientY - rect.top;
    drag = { id: L.hit(L.dots(H.onPhoto(d, photo.id), g.box), px, py, 22), x: px, y: py, moving: false, pointer: event.pointerId };
  });
  $('stage').addEventListener('pointermove', function (event) {
    if (!drag || event.pointerId !== drag.pointer) return;
    var rect = $('stage').getBoundingClientRect(), px = event.clientX - rect.left, py = event.clientY - rect.top;
    if (!drag.moving && Math.abs(px - drag.x) + Math.abs(py - drag.y) < 8) return;
    if (!drag.moving) { drag.moving = true; $('stage').dataset.drag = 'true'; try { $('stage').setPointerCapture(drag.pointer); } catch (e) {} }
    var g = geometry(), at = L.toPhoto(Math.max(g.box.x, Math.min(px, g.box.x + g.box.w)), Math.max(g.box.y, Math.min(py, g.box.y + g.box.h)), g.box);
    if (!at) return;
    if (drag.id) { var hook = H.find(d, drag.id); if (hook) { hook.x = at.x; hook.y = at.y; renderStage(); if (!$('pop').hidden) placePop(hook); } }
    else {
      // Een sleepraampje over een onderdeel: het bolletje komt in het midden, het raampje is wat de specialist bekijkt.
      var a = L.toPhoto(Math.max(g.box.x, Math.min(drag.x, g.box.x + g.box.w)), Math.max(g.box.y, Math.min(drag.y, g.box.y + g.box.h)), g.box);
      var x0 = Math.min(a.x, at.x), y0 = Math.min(a.y, at.y), x1 = Math.max(a.x, at.x), y1 = Math.max(a.y, at.y);
      var p0 = L.toStage(x0, y0, g.box), p1 = L.toStage(x1, y1, g.box), lasso = $('lasso');
      lasso.hidden = false; lasso.style.left = p0.x + 'px'; lasso.style.top = p0.y + 'px'; lasso.style.width = (p1.x - p0.x) + 'px'; lasso.style.height = (p1.y - p0.y) + 'px';
      drag.at = { x: L.round4((x0 + x1) / 2), y: L.round4((y0 + y1) / 2) }; drag.vak = { x: L.round4(x0), y: L.round4(y0), w: L.round4(x1 - x0), h: L.round4(y1 - y0) };
    }
  });
  function endDrag(event) {
    if (!drag || (event && event.pointerId !== drag.pointer)) return;
    var was = drag; drag = null; $('lasso').hidden = true; delete $('stage').dataset.drag;
    if (!was.moving) return;
    dragged = true; setTimeout(function () { dragged = false; }, 0);
    var photo = current(); if (!photo) return;
    if (was.id) { H.touch(d, was.id); keep(); openHook(was.id); return; }
    if (!was.at || !event || event.type !== 'pointerup') return;
    H.tidy(d);
    var hook = H.add(d, { photo: photo.id, x: was.at.x, y: was.at.y });
    if (!hook) { ui.error = 'Een stuk heeft hoogstens ' + H.MAX_HOOKS + ' haakjes.'; renderNote(); return; }
    if (was.vak && was.vak.w > 0.01 && was.vak.h > 0.01) hook.vak = was.vak;
    openHook(hook.id, true);
  }
  // Een tik in de kaart van het haakje is geen tik op de foto (ook niet als de kaart intussen opnieuw is getekend).
  $('pop').addEventListener('click', function (event) { event.stopPropagation(); });
  $('pop').addEventListener('pointerdown', function (event) { event.stopPropagation(); });
  $('stage').addEventListener('pointerup', endDrag);
  $('stage').addEventListener('pointercancel', endDrag);
  $('stage').addEventListener('click', function (event) {
    var photo = current(); if (!photo || ui.busy || dragged || $('pop').contains(event.target)) return;
    var rect = $('stage').getBoundingClientRect(), px = event.clientX - rect.left, py = event.clientY - rect.top, g = geometry();
    var id = L.hit(L.dots(H.onPhoto(d, photo.id), g.box), px, py, 22);
    if (id) { openHook(id); return; }
    if (ui.open && ui.open.hook) { close(); return; }
    var at = L.toPhoto(px, py, g.box); if (!at) return;
    H.tidy(d);
    var hook = H.add(d, { photo: photo.id, x: at.x, y: at.y });
    if (!hook) { ui.error = 'Een stuk heeft hoogstens ' + H.MAX_HOOKS + ' haakjes.'; renderNote(); return; }
    openHook(hook.id, true);
  });
  document.addEventListener('click', function (event) {
    if (!ui.open || !ui.open.hook || $('stage').contains(event.target) || !event.target.isConnected) return;
    if (event.target.closest && event.target.closest('#hook-list')) return;
    close();
  });
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape' && ui.open) close(); });
  $('pick').addEventListener('click', function () { $('file').click(); });
  $('file').addEventListener('change', function () { var list = Array.prototype.slice.call($('file').files); $('file').value = ''; addFiles(list); });
  $('discard').addEventListener('click', function () {
    var edit = !!d.edit;
    if (ui.busy || !confirm(edit ? 'Je wijzigingen weggooien? Het opgeslagen stuk blijft zoals het was.' : 'Dit concept met foto’s weggooien?')) return;
    var id = d.id; clearTimeout(keepTimer); store.remove(id).catch(function () {}).then(fresh).then(function () { if (edit && app().openAccount) app().openAccount(); });
  });
  function save() {
    if (ui.busy) return;
    H.tidy(d);
    var miss = F.missing(d.fields, d.photos);
    // Nog niet compleet: geen foutmelding, maar meteen het eerste dat nog nodig is.
    if (miss.length) { ui.open = null; if (miss[0].key === 'fotos') { ui.open = { photo: true }; renderAll(); } else openField(miss[0].key); return; }
    ui.busy = true; ui.error = ''; ui.note = 'Opslaan…'; ui.open = null; renderAll();
    var images = d.photos.map(function (p) { var image = { file: files.get(p.id), role: p.role, main: !!p.main && !p.internal, internal: !!p.internal }; if (p.path) image.path = p.path; return image; });
    var product = I.product(F.answers(d.fields, d.twijfel, d.origins), d.id, images), gen = generation;
    flush().then(function () {
      return app().publishHooks(product, { ai: H.aiRecord(d, Date.now()), hooks: H.payload(d) }, function (message) { if (gen === generation) { ui.note = message; renderNote(); } });
    }).catch(function (error) { if (gen === generation) ui.error = (error && error.message) || 'Opslaan lukte niet. Je invoer blijft staan.'; })
      .finally(function () { if (gen !== generation) return; ui.busy = false; ui.note = ''; renderAll(); });
  }
  $('save').addEventListener('click', save);
  var reflow = function () { if (!d.photos.length) return; renderStage(); var hook = ui.open && ui.open.hook && H.find(d, ui.open.hook); if (hook && !$('pop').hidden) placePop(hook); };
  if (window.ResizeObserver) new ResizeObserver(reflow).observe($('stage'));
  else window.addEventListener('resize', function () { if (d.photos.length) renderStage(); });

  // ---- Haakjes in elk stuk: een opgeslagen stuk opent hier, met zijn haakjes ----
  var hashOf = function (path) { var m = /\/([a-f0-9]{64})\.[a-z]+$/.exec(path || ''); return m ? m[1] : ''; };
  // De foto's van een opgeslagen stuk als bestanden op dit toestel, met hun maat in pixels.
  function fetchPhotos(list) {
    return Promise.all(list.map(function (p) {
      return fetch(p.src).then(function (r) { if (!r.ok) throw Error('Een foto kon niet worden geopend.'); return r.blob(); }).then(function (blob) {
        var file = new File([blob], 'foto.jpg', { type: blob.type });
        return createImageBitmap(file).then(function (bitmap) { var out = Object.assign({}, p, { file: file, w: bitmap.width, h: bitmap.height, hash: hashOf(p.path) }); bitmap.close(); return out; });
      });
    }));
  }
  function openSaved(id) {
    return flush().then(function () { return app().savedPhotos(id); }).then(function (saved) {
      // Staat er van dit stuk nog een niet-opgeslagen wijziging op dit toestel (dezelfde versie), dan komt die terug.
      return store.get(id).catch(function () { return null; }).then(function (kept) {
        if (kept && kept.draft && kept.draft.edit && kept.draft.version === saved.version && kept.files.length) { load(kept); return; }
        return Promise.all([fetchPhotos(saved.photos), app().savedHooks(id)]).then(function (got) {
          var photos = got[0].map(function (p) { return Object.assign(p, { id: H.uuid() }); });
          stop(); urls.forEach(function (u) { URL.revokeObjectURL(u); });
          files = new Map(); urls = new Map(); small = new Map(); blank();
          d = H.fromSaved({ id: id, photos: photos, fields: I.fromRecord(saved.record), origins: got[1].origins, ai: got[1].ai, hooks: got[1].hooks, messages: got[1].messages });
          d.version = saved.version;
          photos.forEach(function (p) { files.set(p.id, p.file); urls.set(p.id, URL.createObjectURL(p.file)); });
          ui.photo = (d.photos.filter(function (p) { return p.main; })[0] || d.photos[0] || {}).id || null;
          // De foto's gaan bij de eerste wijziging mee naar het concept op dit toestel.
          photosChanged = true;
          try { localStorage.setItem(OPEN_KEY, d.id); } catch (e) {}
          // Nog geen haakjes (een stuk van vóór de haakjes): de regisseur kijkt meteen. Wat Nikki invulde blijft staan.
          if (!d.hooks.length) schedule();
          renderAll();
        });
      });
    });
  }
  // Eén ronde voor de stukken van vóór de haakjes (Martijn, 15 december 2026): per stuk kijkt de regisseur één keer,
  // en zijn haakjes worden bewaard als voorstel van de AI (add_ai_hooks). Gegevens, versie en status van het stuk
  // veranderen niet. Eén stuk tegelijk, op de achtergrond; mislukt een stuk, dan volgende keer opnieuw.
  var TRIED_KEY = 'gsf-haakjes-achteraf', backfilling = null;
  function tried() { try { var v = JSON.parse(localStorage.getItem(TRIED_KEY)); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function backfill(ids) {
    if (backfilling) return backfilling;
    var todo = (ids || []).filter(function (id) { return tried().indexOf(id) < 0; }), added = 0;
    var one = function (id) {
      return app().savedPhotos(id).then(function (saved) { return fetchPhotos(saved.photos); }).then(function (photos) {
        return Promise.all(photos.map(function (p) {
          var scale = Math.min(1, 1024 / Math.max(p.w, p.h));
          return app().prepareImage(p.file, 1024).then(function (file) { return { file: file, w: Math.max(1, Math.round(p.w * scale)), h: Math.max(1, Math.round(p.h * scale)) }; });
        })).then(function (list) {
          return app().regisseur({ files: list.map(function (x) { return x.file; }), sizes: list.map(function (x) { return { w: x.w, h: x.h }; }),
            internal: photos.map(function (p) { return !!p.internal; }), lists: lists() });
        }).then(function (result) {
          var hooks = H.aiHooks(result, photos.map(function (p) { return p.hash; }));
          return hooks.length ? app().addAiHooks(id, hooks) : 0;
        });
      }).then(function (n) {
        added += Number(n) || 0;
        try { localStorage.setItem(TRIED_KEY, JSON.stringify(tried().concat([id]).slice(-500))); } catch (e) {}
      });
    };
    backfilling = todo.reduce(function (chain, id) {
      // Bij de daglimiet of zonder inlog stopt de ronde; een ander probleem slaat alleen dat stuk over.
      return chain.then(function (stopped) { if (stopped) return true; return one(id).then(function () { return false; }, function (e) { return !!(e && (e.status === 429 || e.status === 401 || e.status === 403)); }); });
    }, Promise.resolve(false)).then(function () { return added; }).finally(function () { backfilling = null; });
    return backfilling;
  }

  // ---- Wat de rest van de app mag vragen (app/main.js en Jouw collectie) ----
  window.NikkiHaakjes = {
    // Alleen waarschuwen als het concept niet op dit toestel bewaard kan worden.
    needsLeaveWarning: function () { return ui.cannotKeep && d.photos.length > 0; },
    draftCount: function () { return flush().then(store.list).then(function (list) { return list.length; }).catch(function () { return 0; }); },
    // De kaarten "niet af" in Jouw collectie.
    concepts: function () {
      return flush().then(store.list).then(function (list) {
        // Een niet-opgeslagen wijziging van een opgeslagen stuk is geen nieuw stuk: die komt terug als Nikki het stuk opent.
        return list.filter(function (c) { return !c.draft.edit; }).map(function (c) {
          var draft = Object.assign(H.draft(c.id), c.draft), main = draft.photos.filter(function (p) { return p.main; })[0] || draft.photos[0];
          var file = main && c.files.filter(function (f) { return f.id === main.id; })[0];
          return { id: c.id, haakjes: true, title: Object.keys(draft.fields).length ? F.title(draft.fields) : '', photo: file ? file.file : null,
            priceMinor: F.has(draft.fields.prijs) ? Math.round(draft.fields.prijs * 100) : 0, open: F.missing(draft.fields, draft.photos).length };
        });
      });
    },
    // Een opgeslagen stuk openen, met zijn haakjes en gesprekken (Jouw collectie).
    openSaved: openSaved,
    // De stukken zonder haakjes krijgen ze in één ronde (Jouw collectie, na het laden).
    backfill: backfill,
    openConcept: function (id) { return flush().then(function () { return store.get(id); }).then(function (entry) { if (!entry) throw Error('Dit concept staat niet meer op dit toestel.'); load(entry); }); },
    // Een nieuw stuk begint leeg; wat open stond blijft als concept bewaard.
    newPiece: function () { return flush().then(fresh); },
    // Na inloggen of verversen: verder waar Nikki was.
    restoreDraft: function () {
      var id = null; try { id = localStorage.getItem(OPEN_KEY); } catch (e) {}
      if (!id) return Promise.resolve(false);
      return store.get(id).then(function (entry) { if (!entry) return false; load(entry); return true; }).catch(function () { return false; });
    },
    clearDraft: function () { clearTimeout(keepTimer); return store.clear().catch(function () {}).then(fresh); },
    // Na opslaan: het concept is nu een stuk in de boetiek en verdwijnt van dit toestel.
    reset: function (key) { clearTimeout(keepTimer); return store.remove(key || d.id).catch(function () {}).then(function () { if (!key || key === d.id) fresh(); }); }
  };
  renderAll();
})();
