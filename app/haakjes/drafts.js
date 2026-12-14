// Haakjes-intake: concepten op dit toestel (IndexedDB). Alles van een stuk dat nog niet is opgeslagen staat
// hier: foto's, haakjes, herkomst, correcties en gesprekken. Er gaat niets naar de server tot Nikki opslaat,
// zodat een weggegooid concept nergens rommel achterlaat (Martijn, 13 december 2026).
(function (root) {
  var DB = 'gsf-haakjes', STORE = 'drafts', CONCEPT = 'concept:', PHOTOS = 'photos:';
  function open() {
    return new Promise(function (resolve, reject) {
      var request; try { request = indexedDB.open(DB, 1); } catch (error) { reject(error); return; }
      request.onupgradeneeded = function () { request.result.createObjectStore(STORE); };
      request.onsuccess = function () { resolve(request.result); }; request.onerror = function () { reject(request.error); };
    });
  }
  function run(mode, work) {
    return open().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, mode), result = work(tx.objectStore(STORE));
        tx.oncomplete = function () { resolve(result && result.result); }; tx.onerror = tx.onabort = function () { reject(tx.error); };
      }).finally(function () { db.close(); });
    });
  }
  root.GSFHaakjes.store = {
    // Alle concepten, nieuwste eerst, elk met de eerste foto voor de kaart in Jouw collectie.
    list: function () {
      return run('readonly', function (s) { return s.getAll(IDBKeyRange.bound(CONCEPT, CONCEPT + '￿')); }).then(function (drafts) {
        return Promise.all((drafts || []).filter(function (d) { return d && typeof d === 'object' && d.id; }).map(function (d) {
          return run('readonly', function (s) { return s.get(PHOTOS + d.id); }).then(function (files) { return { id: d.id, draft: d, files: Array.isArray(files) ? files : [] }; });
        }));
      }).then(function (list) { return list.sort(function (a, b) { return (b.draft.at || 0) - (a.draft.at || 0); }); });
    },
    get: function (id) {
      return run('readonly', function (s) { return s.get(CONCEPT + id); }).then(function (draft) {
        if (!draft) return null;
        return run('readonly', function (s) { return s.get(PHOTOS + id); }).then(function (files) { return { id: id, draft: draft, files: Array.isArray(files) ? files : [] }; });
      });
    },
    // files: [{id, file}] of weglaten als de foto's niet zijn veranderd.
    put: function (draft, files) { return run('readwrite', function (s) { if (files) s.put(files, PHOTOS + draft.id); return s.put(draft, CONCEPT + draft.id); }); },
    remove: function (id) { return run('readwrite', function (s) { s.delete(PHOTOS + id); return s.delete(CONCEPT + id); }); },
    clear: function () { return run('readwrite', function (s) { return s.clear(); }); }
  };
})(window);
