// Haakjes-intake: waar de punten en labels komen. Dit is bewust een losse module met zuivere functies
// (geen DOM), zodat we over de plaatsing kunnen itereren zonder de rest te raken (Martijn, 13 december 2026).
// Coördinaten van haakjes zijn altijd genormaliseerd op de foto: 0 is links/boven, 1 is rechts/onder.
// Alleen deze module rekent ze om naar schermpixels, en alleen om te tekenen.
(function (root) {
  var WIDE = 700; // vanaf deze breedte staan de labels naast de foto, zoals in de demo
  function unit(v) { v = Number(v); return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0; }
  function round4(v) { return Math.round(unit(v) * 10000) / 10000; }
  // 'punten': alleen punten op de foto, het label staat in de balk eronder. 'zij': labels links en rechts van de foto.
  function mode(width) { return width >= WIDE ? 'zij' : 'punten'; }
  // De plek van een foto met verhouding ar (breedte/hoogte) in het podium: zo groot mogelijk, niets afgesneden.
  // gutter: ruimte links en rechts die vrij blijft voor labels.
  function fit(stageW, stageH, ar, gutter) {
    gutter = gutter > 0 ? gutter : 0;
    var room = stageW - 2 * gutter;
    if (!(room > 0 && stageH > 0 && ar > 0)) return { x: 0, y: 0, w: 0, h: 0 };
    var w = room, h = w / ar;
    if (h > stageH) { h = stageH; w = h * ar; }
    return { x: (stageW - w) / 2, y: (stageH - h) / 2, w: w, h: h };
  }
  // Een tik op het podium naar een punt op de foto; null als de tik naast de foto valt.
  function toPhoto(px, py, box) {
    if (!box || !(box.w > 0 && box.h > 0)) return null;
    var x = (px - box.x) / box.w, y = (py - box.y) / box.h;
    if (x < 0 || x > 1 || y < 0 || y > 1) return null;
    return { x: round4(x), y: round4(y) };
  }
  function toStage(x, y, box) { return { x: box.x + unit(x) * box.w, y: box.y + unit(y) * box.h }; }
  function dots(hooks, box) {
    return hooks.map(function (h) { var p = toStage(h.x, h.y, box); return { id: h.id, x: p.x, y: p.y }; });
  }
  // Labels naast de foto: links voor punten op de linkerhelft, rechts voor de rest. Elk label staat zo dicht
  // mogelijk op de hoogte van zijn punt; labels die zouden overlappen schuiven uit elkaar en blijven in beeld.
  function sides(hooks, box, options) {
    var o = options || {}, labelH = o.labelH || 44, gap = o.gap === undefined ? 6 : o.gap, pad = o.pad === undefined ? 4 : o.pad;
    var stageH = o.stageH || box.y * 2 + box.h, out = [];
    ['links', 'rechts'].forEach(function (side) {
      var list = hooks.filter(function (h) { return (unit(h.x) < 0.5) === (side === 'links'); })
        .map(function (h) { var p = toStage(h.x, h.y, box); return { id: h.id, side: side, px: p.x, py: p.y, ly: p.y }; })
        .sort(function (a, b) { return a.py - b.py || (a.id < b.id ? -1 : 1); });
      var step = labelH + gap, min = pad + labelH / 2, max = stageH - pad - labelH / 2, i;
      for (i = 0; i < list.length; i++) list[i].ly = Math.max(list[i].ly, i ? list[i - 1].ly + step : min);
      for (i = list.length - 1; i >= 0; i--) list[i].ly = Math.min(list[i].ly, i < list.length - 1 ? list[i + 1].ly - step : max);
      // Past het echt niet (te veel labels), dan beginnen ze bovenaan en lopen ze door: liever lager dan over elkaar.
      for (i = 0; i < list.length; i++) list[i].ly = Math.max(list[i].ly, i ? list[i - 1].ly + step : min);
      list.forEach(function (l) { l.lx = side === 'links' ? box.x - 14 : box.x + box.w + 14; out.push(l); });
    });
    return out;
  }
  // Het punt dat bij een tik hoort: het dichtstbijzijnde binnen de straal (een vinger is groter dan een punt).
  function hit(points, px, py, radius) {
    var best = null, r = radius || 22, d2 = r * r;
    points.forEach(function (p) { var d = (p.x - px) * (p.x - px) + (p.y - py) * (p.y - py); if (d <= d2) { d2 = d; best = p.id; } });
    return best;
  }
  // De uitsnede rond een haakje voor de specialist: een vierkant stuk van de foto, in pixels van de foto.
  function crop(x, y, w, h, share) {
    var side = Math.round(Math.min(Math.max(w, h) * (share || 0.4), Math.min(w, h)));
    var left = Math.round(Math.min(Math.max(unit(x) * w - side / 2, 0), w - side)), top = Math.round(Math.min(Math.max(unit(y) * h - side / 2, 0), h - side));
    return { x: left, y: top, w: side, h: side };
  }
  root.GSFHaakjes = root.GSFHaakjes || {};
  root.GSFHaakjes.layout = { WIDE: WIDE, mode: mode, fit: fit, toPhoto: toPhoto, toStage: toStage, dots: dots, sides: sides, hit: hit, crop: crop, round4: round4 };
})(typeof window !== 'undefined' ? window : globalThis);
