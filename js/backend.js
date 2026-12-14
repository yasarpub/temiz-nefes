/**
 * ============================================================================
 * BACKEND KATMANI — %100 GERÇEK FIREBASE AUTH & CLOUD FIRESTORE
 * ============================================================================
 *
 * Sahte / mock / demo veri katmanı yoktur.
 * - Firebase Authentication (E-posta/Şifre + Misafir / Anonymous Auth)
 * - Cloud Firestore gerçek zamanlı kullanıcı profili ve rol/yetki dinleyicisi
 *   (`users/{uid}` -> role: "user" | "admin", isPremium: bool, isBanned: bool, photoURL)
 */
(function () {
  "use strict";

  const AVATAR_COLORS = [
    "#0B8F6C", "#0D7485", "#2563EB", "#7C3AED",
    "#D97706", "#059669", "#0891B2", "#4F46E5", "#DB2777"
  ];

  const STORAGE_KEYS = {
    DEVICE_ID: "tn_device_id_v1",
    PENDING_PROFILE: "tn_pending_profile_v1"
  };

  function pickColor(seedStr) {
    let hash = 0;
    const s = String(seedStr || "tn");
    for (let i = 0; i < s.length; i++) {
      hash = ((hash << 5) - hash) + s.charCodeAt(i);
      hash |= 0;
    }
    return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
  }

  function getDeviceId() {
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.getDeviceId === "function") {
        const nativeId = String(window.AndroidBridge.getDeviceId() || "").trim();
        if (nativeId) return nativeId;
      }
    } catch (_) {}

    let id = localStorage.getItem(STORAGE_KEYS.DEVICE_ID);
    if (!id) {
      const rand = (window.crypto && crypto.randomUUID)
        ? crypto.randomUUID().replace(/-/g, "").slice(0, 16)
        : (Math.random().toString(36).slice(2) + Date.now().toString(36)).slice(0, 16);
      id = "web_" + rand;
      localStorage.setItem(STORAGE_KEYS.DEVICE_ID, id);
    }
    return id;
  }

  function validateFirebaseSetup() {
    const cfg = window.TEMIZ_NEFES_CONFIG && window.TEMIZ_NEFES_CONFIG.firebase;
    if (!cfg || !cfg.apiKey || !cfg.projectId || String(cfg.apiKey).includes("BURAYA_YAPISTIR")) {
      return { ok: false, reason: "Firebase yapılandırma bilgileri (firebaseConfig) eksik." };
    }
    if (typeof window.firebase === "undefined" || !window.firebase.auth || !window.firebase.firestore) {
      return { ok: false, reason: "Firebase SDK yüklenemedi. İnternet bağlantınızı kontrol edin." };
    }
    return { ok: true, cfg };
  }

  function parseDays(raw) {
    if (raw === "" || raw === null || typeof raw === "undefined") return null;
    const n = parseInt(raw, 10);
    if (Number.isNaN(n) || n < 0) return null;
    return Math.min(9999, n);
  }

  function sanitizePhotoUrl(raw) {
    const url = String(raw || "").trim();
    if (!url) return "";
    try {
      const parsed = new URL(url);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.toString().slice(0, 500);
      }
    } catch (_) {}
    return "";
  }

  function normalizeUserDoc(uid, data, deviceId, email) {
    const d = data || {};
    const role = d.role === "admin" ? "admin" : "user";
    return {
      uid,
      email: email || d.email || null,
      deviceId: d.deviceId || deviceId || "",
      nickname: d.nickname || "Üye",
      photoURL: sanitizePhotoUrl(d.photoURL || ""),
      smokeFreeDays: typeof d.smokeFreeDays === "number" ? d.smokeFreeDays : null,
      motto: d.motto || "",
      avatarColor: d.avatarColor || pickColor(uid),
      role,
      isAdmin: role === "admin",
      isPremium: Boolean(d.isPremium),
      isBanned: Boolean(d.isBanned),
      banReason: d.banReason || "",
      rulesAccepted: Boolean(d.rulesAccepted),
      mutedUntil: d.mutedUntil && d.mutedUntil.toMillis ? d.mutedUntil.toMillis() : 0,
      muteReason: d.muteReason || "",
      blockedUids: Array.isArray(d.blockedUids) ? d.blockedUids : [],
      online: Boolean(d.online),
      lastSeen: d.lastSeen && d.lastSeen.toMillis ? d.lastSeen.toMillis() : 0,
      joinedAt: d.joinedAt && d.joinedAt.toMillis ? d.joinedAt.toMillis() : 0
    };
  }

  class FirebaseBackendService {
    constructor() {
      this.ready = false;
      this.deviceId = getDeviceId();
      this.auth = null;
      this.db = null;
      this.storage = null;
      this.currentUser = null;
      this._authActionInFlight = false;
      this.unsubscribers = [];
      this.premiumMessagesUnsub = null;
      this.activeChannelUnsub = null;
      this.adminUnsubs = [];
      this.heartbeatTimer = null;
      this._presenceBound = false;
      this._onVisibilityChange = null;
      this._onPageHide = null;
      this.callbacks = {
        onConfigError: null,
        onRoomError: null,
        onAuthReady: null,
        onUserUpdated: null,
        onForegroundPush: null,
        onMessages: null,
        onPremiumMessages: null,
        onPrivateRooms: null,
        onDirectChats: null,
        onAdminAllPrivateRooms: null,
        onAdminAllDirectChats: null,
        onMembers: null,
        onBannedList: null,
        onReports: null,
        onAnnouncement: null,
        onBannedLockout: null
      };
    }

    init(callbacks) {
      this.callbacks = Object.assign(this.callbacks, callbacks || {});

      const check = validateFirebaseSetup();
      if (!check.ok) {
        this.ready = false;
        if (this.callbacks.onConfigError) this.callbacks.onConfigError(check.reason);
        return;
      }

      try {
        if (!window.firebase.apps.length) {
          window.firebase.initializeApp(check.cfg);
        }
        this.auth = window.firebase.auth();
        this.db = window.firebase.firestore();
        this.storage = typeof window.firebase.storage === "function" ? window.firebase.storage() : null;
        try {
          this.db.settings({ experimentalAutoDetectLongPolling: true, merge: true });
        } catch (_) {}
        this.ready = true;
      } catch (err) {
        this.ready = false;
        if (this.callbacks.onConfigError) {
          this.callbacks.onConfigError("Firebase başlatılamadı: " + (err && err.message ? err.message : err));
        }
        return;
      }

      this._initAuthStateWatcher();
    }

    isReady() {
      return this.ready;
    }

    isLive() {
      return this.ready;
    }

    // ------------------------------------------------------------------------
    // ADIM 1: FIREBASE AUTHENTICATION & KULLANICI BELGESİ YÖNETİMİ
    // ------------------------------------------------------------------------
    _initAuthStateWatcher() {
      this.auth.onAuthStateChanged(async (fbUser) => {
        if (this._authActionInFlight) return;
        if (!fbUser) {
          this.teardownListeners();
          this.currentUser = null;
          if (this.callbacks.onAuthReady) this.callbacks.onAuthReady(null);
          return;
        }

        try {
          await this._hydrateAndStartSession(fbUser, null);
        } catch (err) {
          console.error("Oturum yükleme hatası:", err);
          if (this.callbacks.onConfigError) {
            this.callbacks.onConfigError("Firestore oturumu yüklenemedi: " + (err && err.message ? err.message : err));
          }
        }
      });
    }

    async _hydrateAndStartSession(fbUser, pendingProfile) {
      const uid = fbUser.uid;
      const userRef = this.db.collection("users").doc(uid);
      const snap = await userRef.get();

      let userObj;
      if (snap.exists) {
        userObj = normalizeUserDoc(uid, snap.data(), this.deviceId, fbUser.email);
        // Mevcut kullanıcı giriş yaptığında sadece güvenli durum alanlarını güncelle
        // (role, isPremium, isBanned alanlarına asla istemciden dokunulmaz!)
        if (!userObj.isBanned) {
          await userRef.set({
            deviceId: this.deviceId,
            online: true,
            lastSeen: window.firebase.firestore.FieldValue.serverTimestamp()
          }, { merge: true });
        }
      } else {
        const stored = pendingProfile || this._consumePendingProfile();
        if (!stored || !stored.nickname) {
          // Henüz profil bilgisi yoksa giriş ekranında kalsın
          if (this.callbacks.onAuthReady) this.callbacks.onAuthReady(null);
          return null;
        }
        // Yeni kullanıcı kaydı: role="user", isPremium=false, isBanned=false
        const newDoc = {
          uid,
          email: fbUser.email || null,
          deviceId: this.deviceId,
          nickname: stored.nickname,
          photoURL: sanitizePhotoUrl(stored.photoURL || ""),
          smokeFreeDays: parseDays(stored.smokeFreeDays),
          motto: "",
          avatarColor: pickColor(stored.nickname + uid),
          role: "user",
          isPremium: false,
          isBanned: false,
          rulesAccepted: false,
          blockedUids: [],
          online: true,
          lastSeen: window.firebase.firestore.FieldValue.serverTimestamp(),
          joinedAt: window.firebase.firestore.FieldValue.serverTimestamp()
        };
        await userRef.set(newDoc);
        userObj = normalizeUserDoc(uid, newDoc, this.deviceId, fbUser.email);
      }

      // Ban kontrolü (hem users/{uid}.isBanned hem banned_users cihaz/UID kontrolü)
      const banRecord = await this._checkBanStatus(userObj);
      if (banRecord) {
        this.teardownListeners();
        this.currentUser = userObj;
        if (this.callbacks.onBannedLockout) this.callbacks.onBannedLockout(banRecord);
        return null;
      }

      this.currentUser = userObj;
      this._startRealtimeListeners();
      if (this.callbacks.onAuthReady) this.callbacks.onAuthReady(this.currentUser);
      return this.currentUser;
    }

    _savePendingProfile(p) {
      localStorage.setItem(STORAGE_KEYS.PENDING_PROFILE, JSON.stringify(p));
    }

    _consumePendingProfile() {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.PENDING_PROFILE);
        localStorage.removeItem(STORAGE_KEYS.PENDING_PROFILE);
        return raw ? JSON.parse(raw) : null;
      } catch (_) {
        return null;
      }
    }

    async _checkBanStatus(userObj) {
      if (userObj && userObj.isBanned) {
        return {
          id: userObj.uid,
          uid: userObj.uid,
          reason: userObj.banReason || "Topluluk kuralları gereği erişiminiz kısıtlandı."
        };
      }
      try {
        const [uSnap, dSnap] = await Promise.all([
          this.db.collection("banned_users").doc(userObj.uid).get(),
          this.db.collection("banned_users").doc("dev_" + this.deviceId).get()
        ]);
        if (uSnap.exists) return Object.assign({ id: uSnap.id }, uSnap.data());
        if (dSnap.exists) return Object.assign({ id: dSnap.id }, dSnap.data());
      } catch (_) {}
      return null;
    }

    async signInQuick({ nickname, smokeFreeDays }) {
      if (!this.ready) throw new Error("Firebase bağlantısı hazır değil.");
      this._authActionInFlight = true;
      try {
        const pending = { nickname, smokeFreeDays: parseDays(smokeFreeDays), photoURL: "" };
        this._savePendingProfile(pending);
        const cred = await this.auth.signInAnonymously();
        return await this._hydrateAndStartSession(cred.user, pending);
      } finally {
        this._authActionInFlight = false;
      }
    }

    async signInEmail({ action, email, password, nickname, smokeFreeDays }) {
      if (!this.ready) throw new Error("Firebase bağlantısı hazır değil.");
      this._authActionInFlight = true;
      try {
        let cred;
        let pending = null;
        if (action === "register") {
          pending = { nickname, smokeFreeDays: parseDays(smokeFreeDays), photoURL: "" };
          this._savePendingProfile(pending);
          cred = await this.auth.createUserWithEmailAndPassword(email, password);
        } else {
          cred = await this.auth.signInWithEmailAndPassword(email, password);
          pending = {
            nickname: nickname || String(email).split("@")[0] || "Üye",
            smokeFreeDays: parseDays(smokeFreeDays),
            photoURL: ""
          };
        }
        return await this._hydrateAndStartSession(cred.user, pending);
      } finally {
        this._authActionInFlight = false;
      }
    }

    async signOut() {
      const uid = this.currentUser && this.currentUser.uid;
      this.teardownListeners();
      if (this.ready && uid) {
        try {
          await this.db.collection("users").doc(uid).set({
            online: false,
            lastSeen: window.firebase.firestore.FieldValue.serverTimestamp()
          }, { merge: true });
        } catch (_) {}
      }
      this.currentUser = null;
      if (this.auth) await this.auth.signOut();
    }

    async updateProfile({ nickname, smokeFreeDays, motto, photoURL }) {
      if (!this.ready || !this.currentUser) throw new Error("Aktif oturum bulunamadı.");
      const safePhoto = typeof photoURL === "string"
        ? sanitizePhotoUrl(photoURL)
        : (this.currentUser.photoURL || "");
      const safeDays = parseDays(smokeFreeDays);
      const safeMotto = String(motto || "").trim().slice(0, 70);

      // Yalnızca kullanıcının kendi profil alanları güncellenir (role, isPremium, isBanned asla gönderilmez)
      await this.db.collection("users").doc(this.currentUser.uid).update({
        nickname,
        smokeFreeDays: safeDays,
        motto: safeMotto,
        photoURL: safePhoto,
        lastSeen: window.firebase.firestore.FieldValue.serverTimestamp()
      });

      this.currentUser.nickname = nickname;
      this.currentUser.smokeFreeDays = safeDays;
      this.currentUser.motto = safeMotto;
      this.currentUser.photoURL = safePhoto;
      return this.currentUser;
    }

    async uploadProfilePhoto(jpegBlob, onProgress) {
      if (!this.ready || !this.currentUser) throw new Error("Aktif oturum bulunamadı.");
      if (!this.storage) throw new Error("Firebase Storage SDK yüklenemedi.");
      if (!jpegBlob || jpegBlob.size <= 0) throw new Error("Geçersiz görsel dosyası.");
      if (jpegBlob.size >= 2 * 1024 * 1024) throw new Error("Görsel boyutu 2 MB sınırını aşıyor.");

      const uid = this.currentUser.uid;
      const ref = this.storage.ref().child(`profile_images/${uid}/avatar.jpg`);
      const uploadTask = ref.put(jpegBlob, {
        contentType: "image/jpeg",
        cacheControl: "public, max-age=3600"
      });

      await new Promise((resolve, reject) => {
        uploadTask.on(
          "state_changed",
          (snap) => {
            if (typeof onProgress === "function" && snap.totalBytes > 0) {
              const pct = Math.round((snap.bytesTransferred / snap.totalBytes) * 100);
              onProgress(pct);
            }
          },
          (err) => reject(err),
          () => resolve()
        );
      });

      const downloadUrl = await ref.getDownloadURL();
      await this.db.collection("users").doc(uid).update({
        photoURL: downloadUrl,
        lastSeen: window.firebase.firestore.FieldValue.serverTimestamp()
      });

      this.currentUser.photoURL = downloadUrl;
      return downloadUrl;
    }

    async removeProfilePhoto() {
      if (!this.ready || !this.currentUser) throw new Error("Aktif oturum bulunamadı.");
      const uid = this.currentUser.uid;
      await this.db.collection("users").doc(uid).update({
        photoURL: "",
        lastSeen: window.firebase.firestore.FieldValue.serverTimestamp()
      });
      if (this.storage) {
        try {
          await this.storage.ref().child(`profile_images/${uid}/avatar.jpg`).delete();
        } catch (_) {}
      }
      this.currentUser.photoURL = "";
      return this.currentUser;
    }

    // ------------------------------------------------------------------------
    // GERÇEK ZAMANLI DİNLEYİCİLER (FIRESTORE)
    // ------------------------------------------------------------------------
    _startRealtimeListeners() {
      this.teardownListeners();
      if (!this.ready || !this.currentUser) return;

      const uid = this.currentUser.uid;
      const devKey = "dev_" + this.deviceId;
      const limit = (window.TEMIZ_NEFES_CONFIG && window.TEMIZ_NEFES_CONFIG.chat && window.TEMIZ_NEFES_CONFIG.chat.historyLimit) || 100;

      // 1) Kendi kullanıcı belgesini anlık dinle (role, isPremium, isBanned değişiklikleri anında yansır)
      const unsubSelf = this.db.collection("users").doc(uid).onSnapshot((snap) => {
        if (!snap.exists || !this.currentUser) return;
        const updated = normalizeUserDoc(uid, snap.data(), this.deviceId, this.currentUser.email);

        if (updated.isBanned) {
          this.teardownListeners();
          if (this.callbacks.onBannedLockout) {
            this.callbacks.onBannedLockout({
              id: uid,
              uid,
              reason: updated.banReason || "Topluluk kuralları gereği erişiminiz kısıtlandı."
            });
          }
          return;
        }

        const wasAdmin = this.currentUser.isAdmin;
        const wasPrem = this.currentUser.isPremium;
        const wasRules = Boolean(this.currentUser.rulesAccepted);
        const prevMuted = this.currentUser.mutedUntil || 0;
        const prevBlocked = JSON.stringify(this.currentUser.blockedUids || []);
        const nextBlocked = JSON.stringify(updated.blockedUids || []);
        this.currentUser = updated;

        if ((updated.isPremium || updated.isAdmin) && !this.premiumMessagesUnsub) {
          this._attachPremiumMessagesListener();
        } else if (!updated.isPremium && !updated.isAdmin && this.premiumMessagesUnsub) {
          this._detachPremiumMessagesListener();
        }

        if (updated.isAdmin && !wasAdmin) {
          this._attachAdminListeners();
        } else if (!updated.isAdmin && wasAdmin) {
          this._detachAdminListeners();
        }

        if (
          wasPrem !== updated.isPremium
          || wasAdmin !== updated.isAdmin
          || wasRules !== Boolean(updated.rulesAccepted)
          || prevMuted !== (updated.mutedUntil || 0)
          || prevBlocked !== nextBlocked
        ) {
          if (this.callbacks.onUserUpdated) this.callbacks.onUserUpdated(updated);
        }
      }, () => {});
      this.unsubscribers.push(unsubSelf);

      // 2) Cihaz ve UID ban koleksiyonu dinleyicileri
      const handleBanSnap = (snap) => {
        if (snap.exists) {
          this.teardownListeners();
          if (this.callbacks.onBannedLockout) {
            this.callbacks.onBannedLockout(Object.assign({ id: snap.id }, snap.data()));
          }
        }
      };
      this.unsubscribers.push(this.db.collection("banned_users").doc(uid).onSnapshot(handleBanSnap, () => {}));
      this.unsubscribers.push(this.db.collection("banned_users").doc(devKey).onSnapshot(handleBanSnap, () => {}));

      // 3) Genel Sohbet Mesajları
      this.unsubscribers.push(
        this.db.collection("messages")
          .orderBy("createdAt", "desc")
          .limit(limit)
          .onSnapshot((snap) => {
            const list = [];
            snap.forEach((doc) => list.push(this._mapMessageDoc(doc)));
            list.reverse();
            if (this.callbacks.onMessages) this.callbacks.onMessages(list);
          }, (err) => {
            console.error("Genel sohbet dinleyici hatası:", err);
            if (this.callbacks.onRoomError) this.callbacks.onRoomError("general", err);
          })
      );

      // 4) Topluluk Üyeleri
      this.unsubscribers.push(
        this.db.collection("users").onSnapshot((snap) => {
          const users = [];
          snap.forEach((doc) => {
            const u = normalizeUserDoc(doc.id, doc.data(), "", null);
            if (!u.isBanned) users.push(u);
          });
          if (this.callbacks.onMembers) this.callbacks.onMembers(users);
        }, () => {})
      );

      // 5) Duyuru Bandı
      this.unsubscribers.push(
        this.db.collection("settings").doc("announcement").onSnapshot((snap) => {
          const text = snap.exists && snap.data() ? (snap.data().text || "") : "";
          if (this.callbacks.onAnnouncement) this.callbacks.onAnnouncement(text);
        }, () => {})
      );

      // 6) Kullanıcının Özel Odaları & DM'leri
      this.unsubscribers.push(
        this.db.collection("private_rooms").onSnapshot((snap) => {
          const list = [];
          snap.forEach((doc) => {
            const d = doc.data();
            const members = Array.isArray(d.memberUids) ? d.memberUids : [];
            const canSee = members.includes(uid)
              || Boolean(d.isOpenPremium && this.currentUser && (this.currentUser.isPremium || this.currentUser.isAdmin));
            if (canSee) {
              list.push({
                id: doc.id,
                name: d.name || "Özel Oda",
                desc: d.desc || "",
                code: d.code || "",
                creatorUid: d.creatorUid || "",
                creatorName: d.creatorName || "Üye",
                isOpenPremium: Boolean(d.isOpenPremium),
                memberUids: members,
                lastMessage: d.lastMessage || "",
                lastMessageAt: d.lastMessageAt && d.lastMessageAt.toMillis ? d.lastMessageAt.toMillis() : 0
              });
            }
          });
          list.sort((a, b) => (b.lastMessageAt || 0) - (a.lastMessageAt || 0));
          if (this.callbacks.onPrivateRooms) this.callbacks.onPrivateRooms(list);
        }, () => {})
      );

      this.unsubscribers.push(
        this.db.collection("direct_chats")
          .where("participants", "array-contains", uid)
          .onSnapshot((snap) => {
            const list = [];
            snap.forEach((doc) => {
              const d = doc.data();
              list.push({
                id: doc.id,
                participants: Array.isArray(d.participants) ? d.participants : [],
                participantNames: d.participantNames || {},
                participantColors: d.participantColors || {},
                lastMessage: d.lastMessage || "",
                lastMessageAt: d.lastMessageAt && d.lastMessageAt.toMillis ? d.lastMessageAt.toMillis() : 0
              });
            });
            list.sort((a, b) => (b.lastMessageAt || 0) - (a.lastMessageAt || 0));
            if (this.callbacks.onDirectChats) this.callbacks.onDirectChats(list);
          }, () => {})
      );

      // 7) Premium / Admin Dinleyicileri
      if (this.currentUser.isPremium || this.currentUser.isAdmin) {
        this._attachPremiumMessagesListener();
      }
      if (this.currentUser.isAdmin) {
        this._attachAdminListeners();
      }

      // 8) Gerçek Zamanlı Çevrimiçi (Presence) Nabzı & Sekme/Uygulama Durumu
      this._bindPresenceHandlers();
      this.heartbeatTimer = setInterval(() => {
        if (this.currentUser && !document.hidden) {
          this._setPresence(true);
        }
      }, 40000);
    }

    _setPresence(isOnline) {
      if (!this.ready || !this.currentUser) return;
      this.db.collection("users").doc(this.currentUser.uid).update({
        online: Boolean(isOnline),
        lastSeen: window.firebase.firestore.FieldValue.serverTimestamp()
      }).catch(() => {});
    }

    _bindPresenceHandlers() {
      if (this._presenceBound) return;
      this._presenceBound = true;
      this._onVisibilityChange = () => {
        if (!this.currentUser) return;
        this._setPresence(!document.hidden);
      };
      this._onPageHide = () => {
        if (!this.currentUser) return;
        this._setPresence(false);
      };
      document.addEventListener("visibilitychange", this._onVisibilityChange);
      window.addEventListener("pagehide", this._onPageHide);
      window.addEventListener("beforeunload", this._onPageHide);
    }

    _unbindPresenceHandlers() {
      if (!this._presenceBound) return;
      this._presenceBound = false;
      if (this._onVisibilityChange) document.removeEventListener("visibilitychange", this._onVisibilityChange);
      if (this._onPageHide) {
        window.removeEventListener("pagehide", this._onPageHide);
        window.removeEventListener("beforeunload", this._onPageHide);
      }
    }

    _mapMessageDoc(doc) {
      const d = doc.data();
      return {
        id: doc.id,
        uid: d.uid,
        deviceId: d.deviceId || "",
        nickname: d.nickname || "Üye",
        photoURL: sanitizePhotoUrl(d.photoURL || ""),
        smokeFreeDays: typeof d.smokeFreeDays === "number" ? d.smokeFreeDays : null,
        avatarColor: d.avatarColor || pickColor(d.uid),
        isAdmin: d.role === "admin" || Boolean(d.isAdmin),
        isPremium: Boolean(d.isPremium),
        type: d.type || "normal",
        text: d.text || "",
        replyTo: d.replyTo || null,
        supportedBy: Array.isArray(d.supportedBy) ? d.supportedBy : [],
        supportCount: typeof d.supportCount === "number" ? d.supportCount : 0,
        createdAt: d.createdAt && d.createdAt.toMillis ? d.createdAt.toMillis() : Date.now()
      };
    }

    _attachPremiumMessagesListener() {
      if (!this.ready || this.premiumMessagesUnsub) return;
      const limit = (window.TEMIZ_NEFES_CONFIG && window.TEMIZ_NEFES_CONFIG.chat && window.TEMIZ_NEFES_CONFIG.chat.historyLimit) || 100;
      this.premiumMessagesUnsub = this.db.collection("premium_messages")
        .orderBy("createdAt", "desc")
        .limit(limit)
        .onSnapshot((snap) => {
          const list = [];
          snap.forEach((doc) => list.push(this._mapMessageDoc(doc)));
          list.reverse();
          if (this.callbacks.onPremiumMessages) this.callbacks.onPremiumMessages(list);
        }, (err) => {
          console.error("Premium sohbet dinleyici hatası:", err);
          if (this.callbacks.onRoomError) this.callbacks.onRoomError("premium", err);
        });
    }

    _detachPremiumMessagesListener() {
      if (this.premiumMessagesUnsub) {
        try { this.premiumMessagesUnsub(); } catch (_) {}
        this.premiumMessagesUnsub = null;
      }
      if (this.callbacks.onPremiumMessages) this.callbacks.onPremiumMessages([]);
    }

    _attachAdminListeners() {
      if (!this.ready || this.adminUnsubs.length) return;

      const uBans = this.db.collection("banned_users").onSnapshot((snap) => {
        const map = new Map();
        snap.forEach((doc) => {
          const d = doc.data();
          const groupKey = d.uid || doc.id;
          if (!map.has(groupKey) || !doc.id.startsWith("dev_")) {
            map.set(groupKey, {
              id: doc.id,
              uid: d.uid || doc.id,
              deviceId: d.deviceId || "",
              nickname: d.nickname || "Üye",
              reason: d.reason || "Topluluk kuralları ihlali",
              bannedAt: d.bannedAt && d.bannedAt.toMillis ? d.bannedAt.toMillis() : Date.now(),
              bannedBy: d.bannedBy || "Admin"
            });
          }
        });
        const list = Array.from(map.values()).sort((a, b) => b.bannedAt - a.bannedAt);
        if (this.callbacks.onBannedList) this.callbacks.onBannedList(list);
      }, () => {});

      const uReports = this.db.collection("reports")
        .orderBy("createdAt", "desc")
        .limit(40)
        .onSnapshot((snap) => {
          const list = [];
          snap.forEach((doc) => {
            const d = doc.data();
            list.push({
              id: doc.id,
              msgId: d.msgId || "",
              room: d.room || "general",
              targetUid: d.targetUid || "",
              targetDeviceId: d.targetDeviceId || "",
              targetNickname: d.targetNickname || "Üye",
              msgText: d.msgText || "",
              reportedBy: d.reportedBy || "Üye",
              createdAt: d.createdAt && d.createdAt.toMillis ? d.createdAt.toMillis() : Date.now()
            });
          });
          if (this.callbacks.onReports) this.callbacks.onReports(list);
        }, () => {});

      const uRooms = this.db.collection("private_rooms").onSnapshot((snap) => {
        const list = [];
        snap.forEach((doc) => {
          const d = doc.data();
          list.push({
            id: doc.id,
            name: d.name || "Özel Oda",
            desc: d.desc || "",
            code: d.code || "",
            creatorUid: d.creatorUid || "",
            creatorName: d.creatorName || "Üye",
            isOpenPremium: Boolean(d.isOpenPremium),
            memberUids: Array.isArray(d.memberUids) ? d.memberUids : [],
            lastMessage: d.lastMessage || "",
            lastMessageAt: d.lastMessageAt && d.lastMessageAt.toMillis ? d.lastMessageAt.toMillis() : 0
          });
        });
        list.sort((a, b) => (b.lastMessageAt || 0) - (a.lastMessageAt || 0));
        if (this.callbacks.onAdminAllPrivateRooms) this.callbacks.onAdminAllPrivateRooms(list);
      }, () => {});

      const uDms = this.db.collection("direct_chats").onSnapshot((snap) => {
        const list = [];
        snap.forEach((doc) => {
          const d = doc.data();
          list.push({
            id: doc.id,
            participants: Array.isArray(d.participants) ? d.participants : [],
            participantNames: d.participantNames || {},
            participantColors: d.participantColors || {},
            lastMessage: d.lastMessage || "",
            lastMessageAt: d.lastMessageAt && d.lastMessageAt.toMillis ? d.lastMessageAt.toMillis() : 0
          });
        });
        list.sort((a, b) => (b.lastMessageAt || 0) - (a.lastMessageAt || 0));
        if (this.callbacks.onAdminAllDirectChats) this.callbacks.onAdminAllDirectChats(list);
      }, () => {});

      this.adminUnsubs.push(uBans, uReports, uRooms, uDms);
    }

    _detachAdminListeners() {
      while (this.adminUnsubs.length) {
        const fn = this.adminUnsubs.pop();
        try { fn(); } catch (_) {}
      }
      if (this.callbacks.onBannedList) this.callbacks.onBannedList([]);
      if (this.callbacks.onReports) this.callbacks.onReports([]);
      if (this.callbacks.onAdminAllPrivateRooms) this.callbacks.onAdminAllPrivateRooms([]);
      if (this.callbacks.onAdminAllDirectChats) this.callbacks.onAdminAllDirectChats([]);
    }

    unsubscribeActiveChannel() {
      if (this.activeChannelUnsub) {
        try { this.activeChannelUnsub(); } catch (_) {}
        this.activeChannelUnsub = null;
      }
    }

    subscribeChannelMessages(channelType, channelId, cb) {
      this.unsubscribeActiveChannel();
      if (!this.ready) return cb([]);
      const rootCol = channelType === "dm" ? "direct_chats" : "private_rooms";
      this.activeChannelUnsub = this.db.collection(rootCol).doc(channelId).collection("messages")
        .orderBy("createdAt", "desc")
        .limit(100)
        .onSnapshot((snap) => {
          const list = [];
          snap.forEach((doc) => list.push(this._mapMessageDoc(doc)));
          list.reverse();
          cb(list);
        }, () => cb([]));
    }

    teardownListeners() {
      while (this.unsubscribers.length) {
        const fn = this.unsubscribers.pop();
        try { fn(); } catch (_) {}
      }
      this._detachPremiumMessagesListener();
      this._detachAdminListeners();
      this.unsubscribeActiveChannel();
      this._unbindPresenceHandlers();
      if (this.heartbeatTimer) {
        clearInterval(this.heartbeatTimer);
        this.heartbeatTimer = null;
      }
    }

    // ------------------------------------------------------------------------
    // SOHBET, ÖZEL ODA, DM VE ADMİN İŞLEMLERİ (SAF FIRESTORE)
    // ------------------------------------------------------------------------
    async sendMessage({ text, type = "normal", replyTo = null, room = "general", channelId = null }) {
      if (!this.ready || !this.currentUser) throw new Error("Oturum bulunamadı.");
      if (room === "premium" && !this.currentUser.isPremium && !this.currentUser.isAdmin) {
        throw new Error("Premium odaya mesaj göndermek için Premium üyelik gerekir.");
      }

      const authUser = this.auth && this.auth.currentUser;
      const activeUid = (authUser && authUser.uid) || this.currentUser.uid;
      const cleanText = String(text || "").trim();
      if (!cleanText || cleanText.length > 500) {
        throw new Error("Mesaj 1 ile 500 karakter arasında olmalıdır.");
      }

      const payload = {
        uid: activeUid,
        deviceId: this.deviceId,
        nickname: this.currentUser.nickname || "Üye",
        photoURL: this.currentUser.photoURL || "",
        smokeFreeDays: this.currentUser.smokeFreeDays ?? null,
        avatarColor: this.currentUser.avatarColor || "#0B8F6C",
        role: this.currentUser.role || "user",
        isAdmin: Boolean(this.currentUser.isAdmin),
        isPremium: Boolean(this.currentUser.isPremium),
        type,
        text: cleanText,
        replyTo: replyTo ? {
          id: replyTo.id,
          nickname: replyTo.nickname,
          text: String(replyTo.text || "").slice(0, 110)
        } : null,
        supportedBy: [],
        supportCount: 0,
        createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
      };

      if (room === "private_room" || room === "dm") {
        if (!channelId) throw new Error("Kanal bulunamadı.");
        const rootCol = room === "dm" ? "direct_chats" : "private_rooms";
        const parentRef = this.db.collection(rootCol).doc(channelId);
        await parentRef.collection("messages").add(payload);
        await parentRef.set({
          lastMessage: text.slice(0, 100),
          lastMessageAt: window.firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
        return;
      }

      const colName = room === "premium" ? "premium_messages" : "messages";
      await this.db.collection(colName).add(payload);
    }

    async toggleSupport(msgId, room = "general", channelId = null) {
      if (!this.ready || !this.currentUser) return;
      const uid = this.currentUser.uid;
      let ref;
      if ((room === "private_room" || room === "dm") && channelId) {
        const rootCol = room === "dm" ? "direct_chats" : "private_rooms";
        ref = this.db.collection(rootCol).doc(channelId).collection("messages").doc(msgId);
      } else {
        const colName = room === "premium" ? "premium_messages" : "messages";
        ref = this.db.collection(colName).doc(msgId);
      }

      await this.db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists) return;
        const data = snap.data();
        const list = Array.isArray(data.supportedBy) ? [...data.supportedBy] : [];
        const idx = list.indexOf(uid);
        if (idx >= 0) list.splice(idx, 1);
        else list.push(uid);
        tx.update(ref, { supportedBy: list, supportCount: list.length });
      });
    }

    async createPrivateRoom({ name, desc, code, isOpenPremium }) {
      if (!this.ready || !this.currentUser || (!this.currentUser.isPremium && !this.currentUser.isAdmin)) {
        throw new Error("Özel oda açmak için Premium üyelik gerekir.");
      }
      const cleanName = String(name || "").trim().slice(0, 36);
      const cleanDesc = String(desc || "").trim().slice(0, 90);
      const cleanCode = String(code || "").trim().toUpperCase().replace(/[^A-Z0-9-]/g, "")
        || ("NFS-" + Math.floor(100 + Math.random() * 900));

      const ref = await this.db.collection("private_rooms").add({
        name: cleanName,
        desc: cleanDesc,
        code: cleanCode,
        creatorUid: this.currentUser.uid,
        creatorName: this.currentUser.nickname,
        isOpenPremium: Boolean(isOpenPremium),
        memberUids: [this.currentUser.uid],
        createdAt: window.firebase.firestore.FieldValue.serverTimestamp(),
        lastMessage: "Oda oluşturuldu",
        lastMessageAt: window.firebase.firestore.FieldValue.serverTimestamp()
      });
      return {
        id: ref.id,
        name: cleanName,
        desc: cleanDesc,
        code: cleanCode,
        creatorUid: this.currentUser.uid,
        creatorName: this.currentUser.nickname,
        isOpenPremium: Boolean(isOpenPremium),
        memberUids: [this.currentUser.uid]
      };
    }

    async joinPrivateRoomByCode(rawCode) {
      if (!this.ready || !this.currentUser) throw new Error("Oturum bulunamadı.");
      const code = String(rawCode || "").trim().toUpperCase();
      if (!code) throw new Error("Lütfen geçerli bir davet kodu girin.");
      const snap = await this.db.collection("private_rooms").where("code", "==", code).limit(1).get();
      if (snap.empty) throw new Error("Bu davet koduna ait özel oda bulunamadı.");
      const doc = snap.docs[0];
      await doc.ref.update({
        memberUids: window.firebase.firestore.FieldValue.arrayUnion(this.currentUser.uid)
      });
      return Object.assign({ id: doc.id }, doc.data());
    }

    async deletePrivateRoom(roomId) {
      if (!this.ready || !this.currentUser) return;
      await this.db.collection("private_rooms").doc(roomId).delete();
    }

    async openOrCreateDirectChat(targetMember) {
      if (!this.ready || !this.currentUser) throw new Error("Oturum bulunamadı.");
      if (!targetMember || !targetMember.uid) throw new Error("Geçersiz üye.");
      if (targetMember.uid === this.currentUser.uid) throw new Error("Kendinize özel mesaj gönderemezsiniz.");

      const participants = [this.currentUser.uid, targetMember.uid].sort();
      const chatId = participants.join("__");
      const ref = this.db.collection("direct_chats").doc(chatId);
      const snap = await ref.get();
      if (snap.exists) {
        return Object.assign({ id: chatId }, snap.data());
      }
      if (!this.currentUser.isPremium && !this.currentUser.isAdmin) {
        throw new Error("Yeni özel mesaj başlatmak için Premium üyelik gerekir.");
      }

      const payload = {
        participants,
        participantNames: {
          [this.currentUser.uid]: this.currentUser.nickname,
          [targetMember.uid]: targetMember.nickname
        },
        participantColors: {
          [this.currentUser.uid]: this.currentUser.avatarColor || "#0B8F6C",
          [targetMember.uid]: targetMember.avatarColor || "#2563EB"
        },
        lastMessage: "",
        lastMessageAt: window.firebase.firestore.FieldValue.serverTimestamp(),
        createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
      };
      await ref.set(payload, { merge: true });
      return Object.assign({ id: chatId }, payload);
    }

    async reportMessage(msg, room = "general") {
      if (!this.ready || !this.currentUser || !msg) return;
      await this.db.collection("reports").add({
        msgId: msg.id,
        room,
        targetUid: msg.uid,
        targetDeviceId: msg.deviceId || "",
        targetNickname: msg.nickname || "Üye",
        msgText: String(msg.text || "").slice(0, 180),
        reportedBy: this.currentUser.nickname,
        reportedByUid: this.currentUser.uid,
        createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
      });
    }

    async dismissReport(reportId) {
      if (!this.ready || !this.currentUser || !this.currentUser.isAdmin) return;
      await this.db.collection("reports").doc(reportId).delete();
    }

    async saveFcmToken(token) {
      const cleanToken = String(token || "").trim();
      if (!this.ready || !this.currentUser || !cleanToken || cleanToken.length > 512) return false;
      await this.db.collection("users").doc(this.currentUser.uid).update({
        fcmToken: cleanToken,
        fcmUpdatedAt: window.firebase.firestore.FieldValue.serverTimestamp()
      });
      this.currentUser.fcmToken = cleanToken;
      return true;
    }

    async initPushNotifications(interactive = false) {
      if (!this.ready || !this.currentUser) {
        return { status: "unsupported", message: "Aktif oturum yok." };
      }

      // 1) Android WebView köprüsü varsa yerel bildirim iznini iste ve yerel FCM token'ını kontrol et
      const hasAndroid = Boolean(window.AndroidBridge && typeof window.AndroidBridge.requestNotificationPermission === "function");
      if (hasAndroid) {
        try {
          const permState = window.AndroidBridge.getNotificationPermissionState
            ? window.AndroidBridge.getNotificationPermissionState()
            : "prompt";
          if (permState !== "granted") {
            const granted = await new Promise((resolve) => {
              let settled = false;
              const timer = setTimeout(() => { if (!settled) { settled = true; resolve(false); } }, 15000);
              window.__onAndroidNotificationPermission = (ok) => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                resolve(Boolean(ok));
              };
              window.AndroidBridge.requestNotificationPermission();
            });
            if (!granted) {
              return { status: "denied", message: "Android bildirim izni verilmedi." };
            }
          }
          const nativeToken = window.AndroidBridge.getFcmToken ? String(window.AndroidBridge.getFcmToken() || "").trim() : "";
          if (nativeToken) {
            await this.saveFcmToken(nativeToken);
            return { status: "fcm_active", token: nativeToken, message: "FCM token kaydedildi." };
          }
        } catch (err) {
          console.warn("Android bildirim kurulumu uyarısı:", err);
        }
      }

      // 2) Web / PWA Firebase Cloud Messaging (FCM)
      if (typeof window.Notification === "undefined") {
        return hasAndroid
          ? { status: "local_only", message: "Android sistem bildirimleri aktif (FCM token için yerel Google Play Services / VAPID gerekir)." }
          : { status: "unsupported", message: "Bu tarayıcı bildirimleri desteklemiyor." };
      }

      let permission = window.Notification.permission;
      if (permission === "default") {
        try {
          permission = await window.Notification.requestPermission();
        } catch (_) {
          permission = "denied";
        }
      }
      if (permission !== "granted") {
        return { status: "denied", message: "Bildirim izni reddedildi." };
      }

      const vapidKey = (window.TEMIZ_NEFES_CONFIG && window.TEMIZ_NEFES_CONFIG.fcm && window.TEMIZ_NEFES_CONFIG.fcm.vapidKey) || "";
      const hasSw = "serviceWorker" in navigator;
      const hasFbMsg = Boolean(window.firebase && typeof window.firebase.messaging === "function");

      if (!hasFbMsg || !hasSw || !vapidKey) {
        return {
          status: vapidKey ? "local_only" : "needs_vapid",
          message: vapidKey
            ? "Sistem bildirimleri aktif; bu ortamda Web Push desteklenmiyor."
            : "Bildirim izni alındı. FCM token kaydı için js/firebase-config.js içine VAPID anahtarı ekleyin."
        };
      }

      try {
        const supported = window.firebase.messaging.isSupported ? await window.firebase.messaging.isSupported() : true;
        if (!supported) {
          return { status: "local_only", message: "Sistem bildirimleri aktif (FCM Web Push bu tarayıcıda desteklenmiyor)." };
        }

        const swReg = await navigator.serviceWorker.register("./firebase-messaging-sw.js");
        const messaging = window.firebase.messaging();

        if (!this._fcmOnMessageBound) {
          this._fcmOnMessageBound = true;
          messaging.onMessage((payload) => {
            if (this.callbacks.onForegroundPush) {
              this.callbacks.onForegroundPush(payload);
            }
          });
        }

        const token = await messaging.getToken({
          vapidKey,
          serviceWorkerRegistration: swReg
        });

        if (token) {
          await this.saveFcmToken(token);
          return { status: "fcm_active", token, message: "FCM push bildirimleri aktif ve token kaydedildi." };
        }
        return { status: "local_only", message: "FCM token alınamadı." };
      } catch (err) {
        console.warn("FCM token alma hatası:", err);
        return {
          status: "local_only",
          message: "Sistem bildirimleri aktif; FCM token alınamadı (" + (err && err.message ? err.message : "desteklenmiyor") + ")."
        };
      }
    }

    async acceptRules() {
      if (!this.ready || !this.currentUser) throw new Error("Oturum bulunamadı.");
      await this.db.collection("users").doc(this.currentUser.uid).set({
        rulesAccepted: true,
        rulesAcceptedAt: window.firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
      this.currentUser.rulesAccepted = true;
      try {
        localStorage.setItem("tn_rules_accepted_" + this.currentUser.uid, "1");
      } catch (_) {}
      return this.currentUser;
    }

    async deleteAccountAndData() {
      if (!this.ready || !this.currentUser || !this.auth) {
        throw new Error("Aktif oturum bulunamadı.");
      }
      const uid = this.currentUser.uid;
      const fbUser = this.auth.currentUser;
      this.teardownListeners();

      // 1) Kullanıcının genel ve premium sohbet mesajlarını temizle (best-effort)
      for (const col of ["messages", "premium_messages"]) {
        try {
          const snap = await this.db.collection(col).where("uid", "==", uid).get();
          if (!snap.empty) {
            const batch = this.db.batch();
            snap.forEach((doc) => batch.delete(doc.ref));
            await batch.commit();
          }
        } catch (_) {}
      }

      // 2) Firestore users/{uid} kaydını kalıcı sil
      await this.db.collection("users").doc(uid).delete();

      // 3) Cihazdaki yerel kayıtları temizle
      try {
        localStorage.removeItem("tn_rules_accepted_" + uid);
        localStorage.removeItem("tn_pledge_dates");
        localStorage.removeItem("tn_gave_support");
      } catch (_) {}

      // 4) Firebase Authentication hesabını kalıcı sil (gerekirse güvenli çıkış)
      this.currentUser = null;
      if (fbUser) {
        try {
          await fbUser.delete();
        } catch (err) {
          await this.auth.signOut();
          if (err && err.code === "auth/requires-recent-login") {
            return { authRequiresRelogin: true };
          }
          throw err;
        }
      }
      return { authRequiresRelogin: false };
    }

    async deleteAndMuteUser({ msgId, room = "general", channelId = null, targetUid, durationMinutes = 1440, reason }) {
      if (!this.ready || !this.currentUser || !this.currentUser.isAdmin) {
        throw new Error("Bu işlem için yönetici yetkisi gerekir.");
      }
      if (msgId) {
        await this.deleteMessage(msgId, room, channelId);
      }
      if (targetUid && targetUid !== this.currentUser.uid) {
        const untilMs = Date.now() + durationMinutes * 60 * 1000;
        const untilTs = window.firebase.firestore.Timestamp.fromMillis(untilMs);
        await this.db.collection("users").doc(targetUid).update({
          mutedUntil: untilTs,
          muteReason: reason || "Kural İhlali (24 Saat Susturma)"
        });
      }
    }

    async unmuteUser(targetUid) {
      if (!this.ready || !this.currentUser || !this.currentUser.isAdmin) {
        throw new Error("Bu işlem için yönetici yetkisi gerekir.");
      }
      await this.db.collection("users").doc(targetUid).update({
        mutedUntil: null,
        muteReason: ""
      });
    }

    async blockUser(targetUid) {
      if (!this.ready || !this.currentUser) throw new Error("Oturum bulunamadı.");
      if (!targetUid || targetUid === this.currentUser.uid) throw new Error("Kendinizi engelleyemezsiniz.");
      await this.db.collection("users").doc(this.currentUser.uid).update({
        blockedUids: window.firebase.firestore.FieldValue.arrayUnion(targetUid)
      });
      if (!this.currentUser.blockedUids.includes(targetUid)) {
        this.currentUser.blockedUids.push(targetUid);
      }
      return this.currentUser;
    }

    async unblockUser(targetUid) {
      if (!this.ready || !this.currentUser) throw new Error("Oturum bulunamadı.");
      await this.db.collection("users").doc(this.currentUser.uid).update({
        blockedUids: window.firebase.firestore.FieldValue.arrayRemove(targetUid)
      });
      this.currentUser.blockedUids = (this.currentUser.blockedUids || []).filter((id) => id !== targetUid);
      return this.currentUser;
    }

    async deleteMessage(msgId, room = "general", channelId = null) {
      if (!this.ready || !this.currentUser) throw new Error("Oturum bulunamadı.");
      if ((room === "private_room" || room === "dm") && channelId) {
        const rootCol = room === "dm" ? "direct_chats" : "private_rooms";
        await this.db.collection(rootCol).doc(channelId).collection("messages").doc(msgId).delete();
        return;
      }
      const colName = room === "premium" ? "premium_messages" : "messages";
      await this.db.collection(colName).doc(msgId).delete();
    }

    async setMemberPremium(targetUid, makePremium) {
      if (!this.ready || !this.currentUser || !this.currentUser.isAdmin) {
        throw new Error("Bu işlem için yönetici yetkisi gerekir.");
      }
      await this.db.collection("users").doc(targetUid).update({
        isPremium: Boolean(makePremium)
      });
    }

    async banUser({ uid, deviceId, nickname, reason, purgeMessages }) {
      if (!this.ready || !this.currentUser || !this.currentUser.isAdmin) {
        throw new Error("Bu işlem için yönetici yetkisi gerekir.");
      }
      if (!uid || uid === this.currentUser.uid) {
        throw new Error("Geçersiz kullanıcı işlemi.");
      }

      const cleanReason = String(reason || "Topluluk kuralları ihlali").trim();
      const batch = this.db.batch();
      const banPayload = {
        uid,
        deviceId: deviceId || "",
        nickname: nickname || "Üye",
        reason: cleanReason,
        bannedBy: this.currentUser.nickname,
        bannedByUid: this.currentUser.uid,
        bannedAt: window.firebase.firestore.FieldValue.serverTimestamp()
      };

      batch.set(this.db.collection("banned_users").doc(uid), banPayload);
      if (deviceId) {
        batch.set(this.db.collection("banned_users").doc("dev_" + deviceId), banPayload);
      }
      batch.set(this.db.collection("users").doc(uid), {
        isBanned: true,
        banReason: cleanReason,
        online: false
      }, { merge: true });
      await batch.commit();

      if (purgeMessages) {
        for (const col of ["messages", "premium_messages"]) {
          try {
            const msgSnap = await this.db.collection(col).where("uid", "==", uid).get();
            const delBatch = this.db.batch();
            msgSnap.forEach((doc) => delBatch.delete(doc.ref));
            await delBatch.commit();
          } catch (_) {}
        }
      }
    }

    async unbanUser(banRecord) {
      if (!this.ready || !this.currentUser || !this.currentUser.isAdmin) {
        throw new Error("Bu işlem için yönetici yetkisi gerekir.");
      }
      const batch = this.db.batch();
      if (banRecord.id) batch.delete(this.db.collection("banned_users").doc(banRecord.id));
      if (banRecord.uid) {
        batch.delete(this.db.collection("banned_users").doc(banRecord.uid));
        batch.set(this.db.collection("users").doc(banRecord.uid), {
          isBanned: false,
          banReason: ""
        }, { merge: true });
      }
      if (banRecord.deviceId) {
        batch.delete(this.db.collection("banned_users").doc("dev_" + banRecord.deviceId));
      }
      await batch.commit();
    }

    async setAnnouncement(text) {
      if (!this.ready || !this.currentUser || !this.currentUser.isAdmin) {
        throw new Error("Bu işlem için yönetici yetkisi gerekir.");
      }
      await this.db.collection("settings").doc("announcement").set({
        text: String(text || "").trim().slice(0, 160),
        updatedBy: this.currentUser.nickname,
        updatedAt: window.firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    }
  }

  window.TemizNefesBackend = new FirebaseBackendService();
})();
