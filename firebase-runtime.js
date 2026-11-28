// Erdem Tekstil Üretim Paneli — Firebase çalışma katmanı.
// Sayfa, Claude sürümündeki veri arayüzünü (claude.use('db'|'user'|'assets'|'downloads')) bekliyor.
// Bu dosya aynı arayüzü Firebase (Firestore + Google ile giriş) üzerinde sağlar; sayfanın iş mantığı değişmez.
// Firebase modülleri dışarıdan verilir (window.ERDEM_FB); böylece testlerde sahte bir Firebase takılabilir.

export function makeRuntime(fb, cfg) {
  const app = fb.initializeApp(cfg.firebase);
  const auth = fb.getAuth(app);
  let fs;
  try {
    fs = fb.initializeFirestore(app, { localCache: fb.persistentLocalCache({ tabManager: fb.persistentMultipleTabManager() }) });
  } catch { fs = fb.getFirestore(app); }


  // Firebase hata kodlarını sayfanın beklediği kodlara çevir
  const mapErr = (e) => {
    const code = e && e.code;
    const out = new Error(e && e.message ? e.message : String(e));
    out.code = code === 'permission-denied' ? 'invalid_argument'
      : code === 'resource-exhausted' ? 'quota_exceeded'
      : code === 'unavailable' ? 'unavailable'
      : code || 'unknown';
    out.cause = e;
    return out;
  };
  const wrap = (p) => p.catch((e) => { throw mapErr(e); });

  const docSnap = (s) => ({ id: s.id, exists: s.exists(), data: () => (s.exists() ? s.data() : undefined) });
  const querySnap = (s) => ({
    docs: s.docs.map((d) => ({ id: d.id, exists: true, data: () => d.data() })),
    metadata: { fromCache: !!(s.metadata && s.metadata.fromCache) },
  });

  function docRef(path) {
    const ref = fb.doc(fs, path);
    return {
      id: ref.id,
      get: () => wrap(fb.getDoc(ref).then(docSnap)),
      set: (data) => wrap(fb.setDoc(ref, data)),
      update: (data) => wrap(fb.updateDoc(ref, data)),
      onSnapshot: (next, err) => fb.onSnapshot(ref, (s) => next(docSnap(s)), (e) => err && err(mapErr(e))),
      // Föy kilidi: Firestore işlemiyle (transaction) alınır. Saat farkı olan bir telefonun
      // uzak gelecekteki kilidi, 30 sn'den uzun görünüyorsa geçersiz sayılır.
      acquire: ({ holder, ttlMs }) => wrap(fb.runTransaction(fs, async (t) => {
        const s = await t.get(ref);
        const now = Date.now();
        const d = s.exists() ? s.data() : null;
        if (d && d.holder !== holder && d.until > now && d.until - now < 30000) return { acquired: false };
        t.set(ref, { holder, until: now + ttlMs });
        return { acquired: true };
      })),
    };
  }
  // ---- Ücretsiz okuma kotasını korumak için: üretim kayıtları yalnız arşivde olmayan föyler için dinlenir.
  // Föy listesi (foyler) sayfanın kendi dinleyicisinden öğrenilir; arşivlenen föyün kayıtları yüklenmez.
  const FILTERED = new Set(['hareketler', 'stok', 'gecmis', 'malzemeSiparisleri', 'sevkler', 'hatalar']);
  let activeIds = null; // null: föy listesi henüz gelmedi
  const activeWatchers = new Set();
  function setActive(ids) {
    const next = new Set(ids);
    if (activeIds && activeIds.size === next.size && [...next].every((x) => activeIds.has(x))) return;
    activeIds = next;
    for (const w of activeWatchers) w();
  }
  function filteredSnapshot(name, next, err) {
    const col = fb.collection(fs, name);
    const chunks = []; // { ids:Set, off, docs:Map, fromCache, got }
    let dead = false;
    const emit = () => {
      if (dead || activeIds === null) return;
      const docs = []; let fromCache = false;
      for (const c of chunks) { if (!c.got || c.fromCache) fromCache = true; for (const [id, d] of c.docs) docs.push({ id, exists: true, data: () => d }); }
      next({ docs, metadata: { fromCache } });
    };
    const listen = (c) => {
      c.off && c.off(); c.got = false; c.docs = new Map();
      c.off = fb.onSnapshot(fb.query(col, fb.where('foyId', 'in', [...c.ids])), { includeMetadataChanges: true }, (s) => {
        c.docs = new Map(s.docs.map((d) => [d.id, d.data()])); c.fromCache = !!(s.metadata && s.metadata.fromCache); c.got = true; emit();
      }, (e) => { if (!dead) { dead = true; stop(); err && err(mapErr(e)); } });
    };
    const sync = () => {
      if (dead || activeIds === null) return;
      for (let i = chunks.length - 1; i >= 0; i--) {
        const c = chunks[i]; const before = c.ids.size;
        for (const id of [...c.ids]) if (!activeIds.has(id)) c.ids.delete(id);
        if (!c.ids.size) { c.off && c.off(); chunks.splice(i, 1); } else if (c.ids.size !== before) c.changed = true;
      }
      const have = new Set(chunks.flatMap((c) => [...c.ids]));
      for (const id of activeIds) {
        if (have.has(id)) continue;
        let c = chunks.find((x) => x.ids.size < 30);
        if (!c) { c = { ids: new Set(), docs: new Map() }; chunks.push(c); }
        c.ids.add(id); c.changed = true;
      }
      for (const c of chunks) if (c.changed) { c.changed = false; listen(c); }
      emit();
    };
    const stop = () => { activeWatchers.delete(sync); for (const c of chunks) c.off && c.off(); };
    activeWatchers.add(sync); sync();
    return () => { dead = true; stop(); };
  }
  async function dumpAll(names) {
    const out = {};
    for (const n of names) {
      const s = await wrap(fb.getDocsFromServer(fb.collection(fs, n)));
      out[n] = s.docs.map((d) => ({ id: d.id, ...d.data() }));
    }
    return out;
  }

  function collectionRef(name) {
    const col = fb.collection(fs, name);
    return {
      doc: (id) => docRef(name + '/' + id),
      onSnapshot: (next, err) => (FILTERED.has(name) ? filteredSnapshot(name, next, err)
        : fb.onSnapshot(col, { includeMetadataChanges: true }, (s) => {
          if (name === 'foyler') setActive(s.docs.filter((d) => !(d.data() || {}).archived).map((d) => d.id));
          next(querySnap(s));
        }, (e) => err && err(mapErr(e)))),
      where: (field, op, value) => ({
        // Kontrol için sunucudan taze okuma; bağlantı yoksa kayıt reddedilir (eski veriyle hesap yapılmaz).
        get: () => wrap(fb.getDocsFromServer(fb.query(col, fb.where(field, op, value))).then(querySnap)),
      }),
    };
  }
  const db = { collection: collectionRef, doc: docRef, dumpAll };

  // Giriş durumu: ilk bildirim gelene kadar bekle
  const authReady = new Promise((res) => { const off = fb.onAuthStateChanged(auth, (u) => { off(); res(u); }); });
  let roleOfMe = null; // sayfanın ilk açılışında okunan rol
  // Yönetim yetkisi: sahibin e-postası yalnız güvenlik kurallarında durur (kod herkese açık).
  // Görev taleplerinin listesini yalnız Yönetim okuyabildiği için, bu okuma başarılıysa kişi Yönetim'dir.
  let admin = false;

  const user = {
    id: async () => (auth.currentUser ? auth.currentUser.uid : null),
    can: async () => !!auth.currentUser,
    canEdit: async () => admin || roleOfMe === 'Yönetim',
  };

  // Fotoğraflar: küçültülüp ayrı 'resimler' koleksiyonuna yazılır, kayıtta "resim:<id>" olarak tutulur.
  async function shrink(blob, maxPx, quality) {
    const url = URL.createObjectURL(blob);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const k = Math.min(1, maxPx / Math.max(img.naturalWidth, img.naturalHeight));
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(img.naturalWidth * k)); cv.height = Math.max(1, Math.round(img.naturalHeight * k));
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      return cv.toDataURL('image/jpeg', quality);
    } finally { URL.revokeObjectURL(url); }
  }
  const assets = {
    upload: async (blob) => {
      let data = await shrink(blob, 1600, 0.6);
      if (data.length > 900000) data = await shrink(blob, 1100, 0.5); // Firestore belge sınırı 1 MB
      const ref = fb.doc(fb.collection(fs, 'resimler'));
      await wrap(fb.setDoc(ref, { data, at: new Date().toISOString(), uid: auth.currentUser ? auth.currentUser.uid : null }));
      return { url: 'resim:' + ref.id, id: ref.id };
    },
  };

  const downloads = {
    save: async ({ filename, data }) => {
      const blob = data instanceof Blob ? data : new Blob([data], { type: /\.csv$/i.test(filename) ? 'text/csv;charset=utf-8' : 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    },
  };

  const runtime = {
    signedIn: false,
    email: null,
    async init() {
      const u = await authReady;
      runtime.signedIn = !!u;
      runtime.email = u ? u.email : null;
      if (u) {
        try { const s = await fb.getDoc(fb.doc(fs, 'roller/' + u.uid)); roleOfMe = s.exists() ? (s.data() || {}).role || null : null; } catch { roleOfMe = null; }
        try { await fb.getDocsFromServer(fb.query(fb.collection(fs, 'rolTalepleri'), fb.limit(1))); admin = true; } catch { admin = false; }
      }
      return runtime;
    },
    use: async (name) => ({ db, user, assets, downloads }[name] || null),
    signIn: async () => {
      const provider = new fb.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      try { await fb.signInWithPopup(auth, provider); }
      catch (e) {
        if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) await fb.signInWithRedirect(auth, provider);
        else throw e;
      }
    },
    signOut: () => fb.signOut(auth),
  };
  return runtime;
}
