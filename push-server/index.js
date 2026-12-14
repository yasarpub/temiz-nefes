/**
 * ============================================================================
 * TEMİZ NEFES TOPLULUK — RENDER.COM FCM PUSH BİLDİRİM SUNUCUSU
 * ============================================================================
 *
 * Cloud Firestore'daki yeni mesajları (Genel Oda, Premium Oda ve 1'e 1 DM)
 * gerçek zamanlı dinler ve ilgili kullanıcıların `users/{uid}.fcmToken`
 * adreslerine Firebase Cloud Messaging (FCM) push bildirimi gönderir.
 *
 * Gerekli Ortam Değişkeni (Render > Environment):
 *   FIREBASE_SERVICE_ACCOUNT_JSON = Firebase Admin Service Account JSON metni
 */
"use strict";

const fs = require("fs");
const express = require("express");
const admin = require("firebase-admin");

const PORT = Number(process.env.PORT || 3000);
const MAX_MULTICAST_BATCH = 500;
const STALE_TOKEN_CODES = new Set([
  "messaging/invalid-registration-token",
  "messaging/registration-token-not-registered"
]);

function loadServiceAccount() {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (rawJson && rawJson.trim()) {
    try {
      return JSON.parse(rawJson);
    } catch (err) {
      throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON geçerli bir JSON değil: " + err.message);
    }
  }

  const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (credPath && fs.existsSync(credPath)) {
    return JSON.parse(fs.readFileSync(credPath, "utf8"));
  }

  throw new Error(
    "Firebase Admin kimlik bilgisi bulunamadı. Render Environment içine FIREBASE_SERVICE_ACCOUNT_JSON ekleyin."
  );
}

// 1. Firebase Admin SDK Başlat
const serviceAccount = loadServiceAccount();
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();
const messaging = admin.messaging();

const stats = {
  startedAt: new Date().toISOString(),
  sentCount: 0,
  failedCount: 0,
  cleanedTokens: 0,
  lastEventAt: null
};

// 2. Hedef token'lara toplu (batch 500) FCM gönder ve geçersiz token'ları temizle
async function sendPushToTargets(targets, { title, body, data }) {
  if (!targets.length) return;

  for (let i = 0; i < targets.length; i += MAX_MULTICAST_BATCH) {
    const chunk = targets.slice(i, i + MAX_MULTICAST_BATCH);
    const tokens = chunk.map((t) => t.token);

    try {
      const response = await messaging.sendEachForMulticast({
        tokens,
        notification: { title, body },
        data: Object.assign({ title, body }, data || {}),
        android: {
          priority: "high",
          ttl: 3600 * 1000,
          notification: {
            channelId: "temiz_nefes_messages_v2",
            sound: "default",
            priority: "high",
            defaultSound: true,
            defaultVibrateTimings: true,
            visibility: "public"
          }
        },
        apns: {
          headers: {
            "apns-priority": "10"
          },
          payload: {
            aps: {
              sound: "default",
              badge: 1
            }
          }
        },
        webpush: {
          headers: { Urgency: "high" },
          notification: {
            title,
            body,
            icon: "/assets/icon-192.png",
            badge: "/assets/icon-192.png",
            tag: (data && data.room) || "temiz-nefes-msg",
            renotify: true,
            silent: false,
            vibrate: [200, 100, 200]
          }
        }
      });

      stats.sentCount += response.successCount;
      stats.failedCount += response.failureCount;
      stats.lastEventAt = new Date().toISOString();

      // Geçersiz/süresi dolmuş token'ları Firestore'dan temizle
      const cleanupOps = [];
      response.responses.forEach((res, idx) => {
        if (!res.success && res.error && STALE_TOKEN_CODES.has(res.error.code)) {
          const targetUid = chunk[idx].uid;
          stats.cleanedTokens += 1;
          cleanupOps.push(
            db.collection("users").doc(targetUid).update({
              fcmToken: admin.firestore.FieldValue.delete()
            }).catch(() => {})
          );
        }
      });
      if (cleanupOps.length) await Promise.all(cleanupOps);
    } catch (err) {
      console.error("[FCM] Toplu gönderim hatası:", err.message);
    }
  }
}

async function collectRecipients({ senderUid, premiumOnly = false, onlyUids = null }) {
  const snap = await db.collection("users").get();
  const seenTokens = new Set();
  const recipients = [];

  snap.forEach((doc) => {
    const u = doc.data() || {};
    const uid = doc.id;
    if (uid === senderUid) return;
    if (u.isBanned === true) return;
    if (Array.isArray(onlyUids) && !onlyUids.includes(uid)) return;
    if (premiumOnly && u.isPremium !== true && u.role !== "admin") return;

    const blocked = Array.isArray(u.blockedUids) ? u.blockedUids : [];
    if (senderUid && blocked.includes(senderUid)) return;

    const token = typeof u.fcmToken === "string" ? u.fcmToken.trim() : "";
    if (!token || seenTokens.has(token)) return;
    seenTokens.add(token);
    recipients.push({ uid, token });
  });

  return recipients;
}

// 3. Genel Oda ve Premium Oda gerçek zamanlı dinleyicileri
function watchRoomCollection(collectionName, roomLabel, premiumOnly) {
  let initialLoaded = false;

  db.collection(collectionName)
    .orderBy("createdAt", "desc")
    .limit(20)
    .onSnapshot(
      async (snapshot) => {
        if (!initialLoaded) {
          initialLoaded = true;
          console.log(`[WATCH] ${collectionName} dinleniyor (başlangıç: ${snapshot.size} mesaj).`);
          return;
        }

        for (const change of snapshot.docChanges()) {
          if (change.type !== "added") continue;
          const msg = change.doc.data() || {};
          if (!msg.text || !msg.uid) continue;

          const senderName = String(msg.nickname || "Üye").slice(0, 40);
          const body = String(msg.text).slice(0, 140);
          const title = msg.type === "sos"
            ? `🌬️ ${senderName} destek istiyor`
            : `${senderName} • ${roomLabel}`;

          try {
            const targets = await collectRecipients({
              senderUid: msg.uid,
              premiumOnly
            });
            await sendPushToTargets(targets, {
              title,
              body,
              data: {
                room: premiumOnly ? "premium" : "general",
                senderUid: String(msg.uid),
                msgId: change.doc.id
              }
            });
          } catch (err) {
            console.error(`[WATCH] ${collectionName} push hatası:`, err.message);
          }
        }
      },
      (err) => {
        console.error(`[WATCH] ${collectionName} dinleyici hatası:`, err.message);
      }
    );
}

// 4. Birebir Özel Mesajlar (DM) dinleyicisi
function watchDirectChats() {
  let initialLoaded = false;
  const lastProcessedAt = new Map();

  db.collection("direct_chats").onSnapshot(
    async (snapshot) => {
      if (!initialLoaded) {
        snapshot.forEach((doc) => {
          const d = doc.data() || {};
          const ts = d.lastMessageAt && d.lastMessageAt.toMillis ? d.lastMessageAt.toMillis() : 0;
          lastProcessedAt.set(doc.id, ts);
        });
        initialLoaded = true;
        console.log(`[WATCH] direct_chats dinleniyor (${snapshot.size} konuşma).`);
        return;
      }

      for (const change of snapshot.docChanges()) {
        if (change.type !== "added" && change.type !== "modified") continue;
        const chatId = change.doc.id;
        const d = change.doc.data() || {};
        const ts = d.lastMessageAt && d.lastMessageAt.toMillis ? d.lastMessageAt.toMillis() : 0;
        const prevTs = lastProcessedAt.get(chatId) || 0;
        if (!ts || ts <= prevTs) continue;
        lastProcessedAt.set(chatId, ts);

        try {
          const latestSnap = await db.collection("direct_chats")
            .doc(chatId)
            .collection("messages")
            .orderBy("createdAt", "desc")
            .limit(1)
            .get();

          if (latestSnap.empty) continue;
          const msgDoc = latestSnap.docs[0];
          const msg = msgDoc.data() || {};
          if (!msg.uid || !msg.text) continue;

          const participants = Array.isArray(d.participants) ? d.participants : [];
          const recipients = await collectRecipients({
            senderUid: msg.uid,
            onlyUids: participants
          });

          await sendPushToTargets(recipients, {
            title: `✉️ ${String(msg.nickname || "Üye").slice(0, 40)} (Özel Mesaj)`,
            body: String(msg.text).slice(0, 140),
            data: {
              room: "dm",
              chatId,
              senderUid: String(msg.uid),
              msgId: msgDoc.id
            }
          });
        } catch (err) {
          console.error("[WATCH] direct_chats push hatası:", err.message);
        }
      }
    },
    (err) => {
      console.error("[WATCH] direct_chats dinleyici hatası:", err.message);
    }
  );
}

watchRoomCollection("messages", "Genel Sohbet", false);
watchRoomCollection("premium_messages", "Premium Oda", true);
watchDirectChats();

// 5. Render Sağlık Kontrolü (Health Check HTTP Sunucusu)
const app = express();

app.get("/", (_req, res) => {
  res.json({
    service: "temiz-nefes-push-server",
    status: "ok",
    stats
  });
});

app.get("/health", (_req, res) => {
  res.status(200).send("ok");
});

app.listen(PORT, () => {
  console.log(`[SERVER] Temiz Nefes Push Sunucusu :${PORT} portunda çalışıyor.`);
});
