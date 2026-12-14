/**
 * ============================================================================
 * DÜNYA İÇİN TEMİZ NEFES — TOPLULUK | FIREBASE YAPILANDIRMASI
 * ============================================================================
 *
 * Gerçek Firebase projesi: temiz-nefes-a82b8
 * Yetkiler (role: "admin", isPremium: true, isBanned: true) istemci tarafında
 * şifreyle değil, doğrudan Cloud Firestore `users/{uid}` belgesi ve Security Rules
 * üzerinden yönetilir.
 */

window.TEMIZ_NEFES_CONFIG = {
  firebase: {
    apiKey: "AIzaSyASMr4XOazBCUks5YxTH-4PhvN64hg5hhc",
    authDomain: "temiz-nefes-a82b8.firebaseapp.com",
    projectId: "temiz-nefes-a82b8",
    storageBucket: "temiz-nefes-a82b8.firebasestorage.app",
    messagingSenderId: "744312948112",
    appId: "1:744312948112:web:d97df1cbbc6fdd61019f15",
    measurementId: "G-WCWTRRPD18"
  },

  // Firebase Cloud Messaging (Web Push VAPID Anahtarı)
  // Firebase Console > Project Settings > Cloud Messaging > Web Push certificates
  // bölümünden "Generate key pair" diyerek aldığınız anahtarı buraya yapıştırın.
  fcm: {
    vapidKey: ""
  },

  chat: {
    maxMessageLength: 500,
    minIntervalMs: 2500,       // İki mesaj arası minimum bekleme (2.5 sn)
    burstWindowMs: 20000,      // Hız sınırı penceresi (20 sn)
    burstMaxMessages: 5,       // 20 saniyede en fazla 5 mesaj
    historyLimit: 100          // Odada yüklenecek son mesaj sayısı
  }
};
