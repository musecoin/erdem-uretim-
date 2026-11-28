// Firebase projenizin bilgileri. Firebase konsolu › Proje ayarları › Genel › "Web uygulamanız" bölümündeki
// firebaseConfig değerlerini buraya yazın. Bu bilgiler gizli değildir; güvenliği firestore.rules sağlar.
window.ERDEM_CONFIG = {
  firebase: {
    apiKey: 'BURAYA_API_KEY',
    authDomain: 'PROJE.firebaseapp.com',
    projectId: 'PROJE',
    appId: 'BURAYA_APP_ID',
  },
  // Uygulamanın sahibi (her zaman Yönetim yetkisi olur). firestore.rules içindeki adresle aynı olmalı.
  sahipEposta: 'sahip@ornek.com',
};
