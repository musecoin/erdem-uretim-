// Firebase'i yükler ve sayfaya çalışma katmanını verir.
import { makeRuntime } from './firebase-runtime.js';

const V = '11.0.2';
const base = `https://www.gstatic.com/firebasejs/${V}/`;

(async () => {
  try {
    const cfg = window.ERDEM_CONFIG;
    if (!cfg || !cfg.firebase || !cfg.firebase.apiKey || /BURAYA/.test(cfg.firebase.apiKey)) throw Object.assign(new Error('config'), { code: 'config' });
    const fb = window.ERDEM_FB || Object.assign({},
      await import(base + 'firebase-app.js'),
      await import(base + 'firebase-auth.js'),
      await import(base + 'firebase-firestore.js'));
    const rt = makeRuntime(fb, cfg);
    await rt.init();
    window.__erdemResolve(rt);
  } catch (e) {
    console.error('[erdem] başlatılamadı', e);
    window.__erdemResolve({ failed: e && e.code === 'config' ? 'config' : 'load' });
  }
})();

// Telefona kurulabilir uygulama (PWA): çevrimdışı açılış için dosyaları önbelleğe alır
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
