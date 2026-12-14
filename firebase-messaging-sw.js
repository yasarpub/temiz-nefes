/* ============================================================================
   FIREBASE CLOUD MESSAGING — ARKA PLAN BİLDİRİM SERVİS ÇALIŞANI (SW)
   ============================================================================ */
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyASMr4XOazBCUks5YxTH-4PhvN64hg5hhc",
  authDomain: "temiz-nefes-a82b8.firebaseapp.com",
  projectId: "temiz-nefes-a82b8",
  storageBucket: "temiz-nefes-a82b8.firebasestorage.app",
  messagingSenderId: "744312948112",
  appId: "1:744312948112:web:d97df1cbbc6fdd61019f15"
});

const messaging = firebase.messaging();

// Uygulama arka plandayken FCM push mesajı geldiğinde sistem bildirimi göster
messaging.onBackgroundMessage((payload) => {
  const notif = (payload && payload.notification) || {};
  const data = (payload && payload.data) || {};
  const title = notif.title || data.title || "Temiz Nefes Topluluk";
  const body = notif.body || data.body || "Yeni bir topluluk mesajı var.";

  self.registration.showNotification(title, {
    body,
    icon: "./assets/icon-192.png",
    badge: "./assets/icon-192.png",
    tag: data.room || "temiz-nefes-msg",
    renotify: true,
    silent: false,
    vibrate: [200, 100, 200],
    data: { url: "./index.html" }
  });
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ("focus" in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow("./index.html");
      }
    })
  );
});
