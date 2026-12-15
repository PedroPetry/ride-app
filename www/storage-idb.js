/* ===== Ride — Banco Offline IndexedDB (RideDB) =====
 * Substitui o limite de ~5 MB do localStorage por armazenamento IndexedDB
 * (centenas de MB / GB), mantendo 100% de funcionamento offline no Android,
 * iOS e navegador, com:
 *   - Object store `kv`: contas, sessão, preferências e dados principais
 *   - Object store `photos`: fotos dos veículos em Blob binário (~33% menores)
 *   - Object store `tripPaths`: trajetos GPS separados por viagem (salvamento rápido)
 *   - Migração automática e segura de dados antigos do localStorage
 *   - Fallback automático para localStorage se o ambiente bloquear IndexedDB
 */
(function (global) {
  'use strict';

  const DB_NAME = 'ride-offline-db';
  const DB_VERSION = 1;
  const STORES = { kv: 'kv', photos: 'photos', paths: 'tripPaths' };
  const DATA_PREFIX = 'ride:v1:data:';
  const PHOTO_PREFIX = 'ride:v1:photo:';
  const PREFS_KEY = 'ride:v1:prefs';

  let _db = null;
  let _mode = 'memory'; // 'indexeddb' | 'localStorage' | 'memory'
  let _ready = false;
  let _initPromise = null;
  let _writeChain = Promise.resolve();

  // Caches síncronos em memória (mantêm leitura 0 ms no app inteiro)
  const _kvMem = Object.create(null);
  const _kvSizes = Object.create(null);
  const _photoUrls = Object.create(null); // id -> blob: URL ou data: URL
  const _photoBlobs = Object.create(null); // id -> Blob (quando em IDB)
  const _photoSizes = Object.create(null);
  const _pathSavedLen = Object.create(null); // tripId -> length já salvo no IDB
  const _pathSizes = Object.create(null);
  const _pathOwner = Object.create(null); // tripId -> accountKey

  const _meta = {
    persisted: false,
    quotaBytes: 0,
    browserUsageBytes: 0,
    migrated: null,
    lastError: '',
  };

  /* ---------- Utilitários ---------- */
  function byteLen(val) {
    try {
      const s = typeof val === 'string' ? val : JSON.stringify(val);
      return s ? s.length * 2 : 0;
    } catch (e) {
      return 0;
    }
  }

  function dataUrlToBlob(dataUrl) {
    try {
      const parts = String(dataUrl).split(',');
      if (parts.length < 2) return null;
      const mimeMatch = parts[0].match(/data:([^;]+);base64/i);
      const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
      const bin = atob(parts[1]);
      const len = bin.length;
      const u8 = new Uint8Array(len);
      for (let i = 0; i < len; i++) u8[i] = bin.charCodeAt(i);
      return new Blob([u8], { type: mime });
    } catch (e) {
      return null;
    }
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      if (!blob) { resolve(null); return; }
      const rd = new FileReader();
      rd.onload = () => resolve(rd.result);
      rd.onerror = () => reject(rd.error || new Error('FileReader error'));
      rd.readAsDataURL(blob);
    });
  }

  function reqToPromise(req) {
    return new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function txDone(tx) {
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error || new Error('IndexedDB tx aborted'));
      tx.onerror = () => reject(tx.error || new Error('IndexedDB tx error'));
    });
  }

  function openDatabase() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB indisponível'));
        return;
      }
      let req;
      try {
        req = indexedDB.open(DB_NAME, DB_VERSION);
      } catch (e) {
        reject(e);
        return;
      }
      req.onupgradeneeded = ev => {
        const db = ev.target.result;
        if (!db.objectStoreNames.contains(STORES.kv)) db.createObjectStore(STORES.kv, { keyPath: 'k' });
        if (!db.objectStoreNames.contains(STORES.photos)) db.createObjectStore(STORES.photos, { keyPath: 'id' });
        if (!db.objectStoreNames.contains(STORES.paths)) {
          const st = db.createObjectStore(STORES.paths, { keyPath: 'id' });
          st.createIndex('by_account', 'accountKey', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('Falha ao abrir IndexedDB'));
      req.onblocked = () => reject(new Error('IndexedDB bloqueado por outra aba'));
    });
  }

  function enqueue(fn) {
    _writeChain = _writeChain.then(fn).catch(err => {
      _meta.lastError = String((err && err.message) || err || 'Erro ao gravar');
    });
    return _writeChain;
  }

  /* ---------- Separação / Reidratação de Trajetos GPS ---------- */
  function stripPathsForDisk(accountKey, data) {
    if (!data || typeof data !== 'object' || !Array.isArray(data.trips)) {
      return { slim: data, pathsToSave: [], activeTripIds: null };
    }
    const pathsToSave = [];
    const activeTripIds = new Set();
    const slimTrips = data.trips.map(t => {
      if (!t || !t.id) return t;
      activeTripIds.add(t.id);
      if (Array.isArray(t.path) && t.path.length > 0) {
        if (_pathSavedLen[t.id] !== t.path.length) {
          pathsToSave.push({
            id: t.id,
            accountKey,
            path: t.path,
            count: t.path.length,
            updatedAt: Date.now(),
          });
        }
        const copy = Object.assign({}, t);
        copy.path = [];
        copy._pathInIdb = true;
        copy._pathCount = t.path.length;
        return copy;
      }
      return t;
    });
    const slim = Object.assign({}, data, { trips: slimTrips });
    return { slim, pathsToSave, activeTripIds };
  }

  function rehydrateAccountPaths(data, pathMap) {
    if (!data || typeof data !== 'object' || !Array.isArray(data.trips)) return data;
    data.trips.forEach(t => {
      if (!t || !t.id) return;
      if (t._pathInIdb && pathMap[t.id]) {
        t.path = pathMap[t.id];
      }
      delete t._pathInIdb;
      delete t._pathCount;
    });
    return data;
  }

  /* ---------- Persistência de KV + TripPaths ---------- */
  async function writeKVToIdb(k, v) {
    if (!_db) return;
    const isAccData = k.startsWith(DATA_PREFIX);
    const prep = isAccData ? stripPathsForDisk(k, v) : { slim: v, pathsToSave: [], activeTripIds: null };
    const stores = isAccData ? [STORES.kv, STORES.paths] : [STORES.kv];
    const tx = _db.transaction(stores, 'readwrite');
    tx.objectStore(STORES.kv).put({ k, v: prep.slim, updatedAt: Date.now() });

    if (isAccData) {
      const pStore = tx.objectStore(STORES.paths);
      prep.pathsToSave.forEach(rec => {
        pStore.put(rec);
        _pathSavedLen[rec.id] = rec.count;
        _pathOwner[rec.id] = k;
        _pathSizes[rec.id] = byteLen(rec.path);
      });
      // Remove trajetos órfãos de viagens excluídas desta conta
      if (prep.activeTripIds) {
        Object.keys(_pathOwner).forEach(tid => {
          if (_pathOwner[tid] === k && !prep.activeTripIds.has(tid)) {
            pStore.delete(tid);
            delete _pathOwner[tid];
            delete _pathSavedLen[tid];
            delete _pathSizes[tid];
          }
        });
      }
    }
    await txDone(tx);
    _kvSizes[k] = byteLen(prep.slim);
  }

  async function deleteKVFromIdb(k) {
    if (!_db) return;
    const isAccData = k.startsWith(DATA_PREFIX);
    const stores = isAccData ? [STORES.kv, STORES.paths] : [STORES.kv];
    const tx = _db.transaction(stores, 'readwrite');
    tx.objectStore(STORES.kv).delete(k);
    if (isAccData) {
      const pStore = tx.objectStore(STORES.paths);
      Object.keys(_pathOwner).forEach(tid => {
        if (_pathOwner[tid] === k) {
          pStore.delete(tid);
          delete _pathOwner[tid];
          delete _pathSavedLen[tid];
          delete _pathSizes[tid];
        }
      });
    }
    await txDone(tx);
    delete _kvSizes[k];
  }

  /* ---------- Persistência de Fotos (Blob) ---------- */
  async function writePhotoToIdb(id, blob, dataUrlFallback) {
    if (!_db) return;
    const tx = _db.transaction([STORES.photos], 'readwrite');
    const rec = blob
      ? { id, blob, mime: blob.type || 'image/jpeg', size: blob.size, updatedAt: Date.now() }
      : { id, dataUrl: dataUrlFallback, mime: 'image/jpeg', size: byteLen(dataUrlFallback), updatedAt: Date.now() };
    tx.objectStore(STORES.photos).put(rec);
    await txDone(tx);
    _photoSizes[id] = rec.size || 0;
  }

  async function deletePhotoFromIdb(id) {
    if (!_db) return;
    const tx = _db.transaction([STORES.photos], 'readwrite');
    tx.objectStore(STORES.photos).delete(id);
    await txDone(tx);
    delete _photoSizes[id];
  }

  /* ---------- Migração Automática do localStorage ---------- */
  async function migrateFromLocalStorage() {
    if (typeof localStorage === 'undefined' || !_db) return null;
    const lsKv = [];
    const lsPhotos = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !k.startsWith('ride:v1:')) continue;
        const raw = localStorage.getItem(k);
        if (raw == null) continue;
        if (k.startsWith(PHOTO_PREFIX)) {
          const id = k.slice(PHOTO_PREFIX.length);
          if (id && raw.startsWith('data:image/') && !(id in _photoUrls)) {
            lsPhotos.push({ id, key: k, dataUrl: raw });
          }
        } else if (!(k in _kvMem)) {
          try {
            lsKv.push({ k, v: JSON.parse(raw) });
          } catch (e) {}
        }
      }
    } catch (e) {
      return null;
    }

    if (!lsKv.length && !lsPhotos.length) return null;

    // Grava tudo no IndexedDB primeiro
    for (const item of lsKv) {
      _kvMem[item.k] = item.v;
      await writeKVToIdb(item.k, item.v);
    }
    for (const p of lsPhotos) {
      const blob = dataUrlToBlob(p.dataUrl);
      if (blob && typeof URL !== 'undefined' && URL.createObjectURL) {
        _photoBlobs[p.id] = blob;
        _photoUrls[p.id] = URL.createObjectURL(blob);
      } else {
        _photoUrls[p.id] = p.dataUrl;
      }
      await writePhotoToIdb(p.id, blob, p.dataUrl);
    }

    // Só remove do localStorage após confirmação no IndexedDB (mantém prefs p/ tema instantâneo)
    try {
      lsKv.forEach(item => {
        if (item.k !== PREFS_KEY) localStorage.removeItem(item.k);
      });
      lsPhotos.forEach(p => localStorage.removeItem(p.key));
    } catch (e) {}

    return { at: new Date().toISOString(), keys: lsKv.length, photos: lsPhotos.length };
  }

  async function refreshStorageEstimate() {
    try {
      if (navigator.storage && navigator.storage.estimate) {
        const est = await navigator.storage.estimate();
        _meta.quotaBytes = est.quota || 0;
        _meta.browserUsageBytes = est.usage || 0;
      }
      if (navigator.storage && navigator.storage.persisted) {
        _meta.persisted = !!(await navigator.storage.persisted());
      }
    } catch (e) {}
  }

  /* ---------- Inicialização Principal ---------- */
  async function init() {
    if (_ready) return { mode: _mode, migrated: _meta.migrated };
    if (_initPromise) return _initPromise;

    _initPromise = (async () => {
      try {
        _db = await openDatabase();
        _mode = 'indexeddb';

        // 1. Carrega kv, photos e tripPaths existentes do IndexedDB para a memória
        const tx = _db.transaction([STORES.kv, STORES.photos, STORES.paths], 'readonly');
        const [kvRows, photoRows, pathRows] = await Promise.all([
          reqToPromise(tx.objectStore(STORES.kv).getAll()),
          reqToPromise(tx.objectStore(STORES.photos).getAll()),
          reqToPromise(tx.objectStore(STORES.paths).getAll()),
        ]);

        const pathMap = Object.create(null);
        (pathRows || []).forEach(rec => {
          if (!rec || !rec.id) return;
          pathMap[rec.id] = Array.isArray(rec.path) ? rec.path : [];
          _pathSavedLen[rec.id] = pathMap[rec.id].length;
          _pathOwner[rec.id] = rec.accountKey || '';
          _pathSizes[rec.id] = byteLen(pathMap[rec.id]);
        });

        (kvRows || []).forEach(rec => {
          if (!rec || !rec.k) return;
          _kvSizes[rec.k] = byteLen(rec.v);
          _kvMem[rec.k] = rec.k.startsWith(DATA_PREFIX)
            ? rehydrateAccountPaths(rec.v, pathMap)
            : rec.v;
        });

        (photoRows || []).forEach(rec => {
          if (!rec || !rec.id) return;
          _photoSizes[rec.id] = rec.size || 0;
          if (rec.blob && typeof URL !== 'undefined' && URL.createObjectURL) {
            _photoBlobs[rec.id] = rec.blob;
            _photoUrls[rec.id] = URL.createObjectURL(rec.blob);
          } else if (rec.dataUrl) {
            _photoUrls[rec.id] = rec.dataUrl;
          }
        });

        // 2. Migra dados antigos do localStorage se existirem
        _meta.migrated = await migrateFromLocalStorage();

        // 3. Solicita armazenamento persistente (evita limpeza automática no Android/Chrome)
        if (navigator.storage && navigator.storage.persist) {
          navigator.storage.persist().then(ok => { _meta.persisted = !!ok; }).catch(() => {});
        }
        refreshStorageEstimate();
      } catch (e) {
        // Fallback seguro: localStorage (idêntico ao Ride anterior)
        _db = null;
        _meta.lastError = String((e && e.message) || e || '');
        try {
          localStorage.setItem('ride:probe', '1');
          localStorage.removeItem('ride:probe');
          _mode = 'localStorage';
        } catch (lsErr) {
          _mode = 'memory';
        }
      }
      _ready = true;
      return { mode: _mode, migrated: _meta.migrated };
    })();

    return _initPromise;
  }

  /* ---------- API Pública Síncrona + Assíncrona ---------- */
  function getKV(k, def) {
    if (k in _kvMem) return _kvMem[k];
    if (_mode === 'localStorage' || !_ready) {
      try {
        const raw = localStorage.getItem(k);
        if (raw != null) {
          const parsed = JSON.parse(raw);
          _kvMem[k] = parsed;
          return parsed;
        }
      } catch (e) {}
    }
    return def !== undefined ? def : null;
  }

  function setKV(k, v) {
    _kvMem[k] = v;
    // Espelha prefs (tema) no localStorage para abertura sem piscar tema
    if (k === PREFS_KEY) {
      try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
    }
    if (_mode === 'indexeddb' && _db) {
      enqueue(() => writeKVToIdb(k, v));
      return true;
    }
    if (_mode === 'localStorage' || !_ready) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
        _kvSizes[k] = byteLen(v);
        return true;
      } catch (e) {
        return false;
      }
    }
    return false;
  }

  function delKV(k) {
    delete _kvMem[k];
    delete _kvSizes[k];
    if (_mode === 'indexeddb' && _db) {
      enqueue(() => deleteKVFromIdb(k));
    }
    try { localStorage.removeItem(k); } catch (e) {}
  }

  function getPhoto(id) {
    if (!id) return null;
    if (id in _photoUrls) return _photoUrls[id];
    if (_mode === 'localStorage' || !_ready) {
      try {
        const raw = localStorage.getItem(PHOTO_PREFIX + id);
        if (raw && raw.startsWith('data:image/')) {
          _photoUrls[id] = raw;
          return raw;
        }
      } catch (e) {}
    }
    return null;
  }

  function setPhoto(id, dataUrl) {
    if (!id || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) return false;
    // Libera ObjectURL anterior se existir
    if (_photoUrls[id] && _photoUrls[id].startsWith('blob:') && typeof URL !== 'undefined' && URL.revokeObjectURL) {
      try { URL.revokeObjectURL(_photoUrls[id]); } catch (e) {}
    }

    if (_mode === 'indexeddb' && _db) {
      const blob = dataUrlToBlob(dataUrl);
      if (blob && typeof URL !== 'undefined' && URL.createObjectURL) {
        _photoBlobs[id] = blob;
        _photoUrls[id] = URL.createObjectURL(blob);
        _photoSizes[id] = blob.size;
      } else {
        delete _photoBlobs[id];
        _photoUrls[id] = dataUrl;
        _photoSizes[id] = byteLen(dataUrl);
      }
      enqueue(() => writePhotoToIdb(id, blob, dataUrl));
      return true;
    }

    _photoUrls[id] = dataUrl;
    try {
      localStorage.setItem(PHOTO_PREFIX + id, dataUrl);
      _photoSizes[id] = byteLen(dataUrl);
      return true;
    } catch (e) {
      return false;
    }
  }

  function delPhoto(id) {
    if (!id) return;
    if (_photoUrls[id] && _photoUrls[id].startsWith('blob:') && typeof URL !== 'undefined' && URL.revokeObjectURL) {
      try { URL.revokeObjectURL(_photoUrls[id]); } catch (e) {}
    }
    delete _photoUrls[id];
    delete _photoBlobs[id];
    delete _photoSizes[id];
    if (_mode === 'indexeddb' && _db) {
      enqueue(() => deletePhotoFromIdb(id));
    }
    try { localStorage.removeItem(PHOTO_PREFIX + id); } catch (e) {}
  }

  async function photoToDataUrl(id) {
    if (!id) return null;
    if (_photoBlobs[id]) {
      try { return await blobToDataUrl(_photoBlobs[id]); } catch (e) { return null; }
    }
    const u = getPhoto(id);
    return u && u.startsWith('data:image/') ? u : null;
  }

  async function collectPhotosAsync(vehicles) {
    const out = {};
    for (const v of (vehicles || [])) {
      const d = await photoToDataUrl(v.id);
      if (d) out[v.id] = d;
    }
    return out;
  }

  function stats() {
    const sum = obj => Object.values(obj).reduce((a, b) => a + (Number(b) || 0), 0);
    let kvBytes = sum(_kvSizes);
    const photosBytes = sum(_photoSizes);
    const tripPathsBytes = sum(_pathSizes);
    if (!kvBytes && _mode === 'localStorage') {
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith('ride:')) kvBytes += (localStorage.getItem(k) || '').length * 2;
        }
      } catch (e) {}
    }
    return {
      mode: _mode,
      ready: _ready,
      kvBytes,
      photosBytes,
      tripPathsBytes,
      totalBytes: kvBytes + photosBytes + tripPathsBytes,
      photoCount: Object.keys(_photoUrls).length,
      tripPathCount: Object.keys(_pathSavedLen).length,
      quotaBytes: _meta.quotaBytes,
      browserUsageBytes: _meta.browserUsageBytes,
      persisted: _meta.persisted,
      migrated: _meta.migrated,
      lastError: _meta.lastError,
    };
  }

  function flush() {
    return _writeChain;
  }

  // Garante gravação antes de o sistema suspender a página
  if (typeof global.addEventListener === 'function') {
    global.addEventListener('pagehide', () => { flush(); });
  }

  global.RideDB = {
    DB_NAME,
    DB_VERSION,
    init,
    flush,
    refreshStorageEstimate,
    get mode() { return _mode; },
    get ready() { return _ready; },
    getKV,
    setKV,
    delKV,
    getPhoto,
    setPhoto,
    delPhoto,
    photoToDataUrl,
    collectPhotosAsync,
    stats,
  };
})(window);
