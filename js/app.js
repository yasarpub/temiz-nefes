/**
 * ============================================================================
 * DÜNYA İÇİN TEMİZ NEFES — TOPLULUK | ANA ARAYÜZ KONTROLCÜSÜ
 * ============================================================================
 */
(function () {
  "use strict";

  const MOTIVATION_QUOTES = [
    "Her temiz nefes yeni bir başlangıçtır. Zorlandığın an nefes egzersizini aç veya sohbete yaz.",
    "Sigara isteği ortalama 3–5 dakika sürer; bir bardak su iç ve 3 tur nefes egzersizi yap.",
    "Bugün yakmadığın her sigara, yarın daha özgür ve derin alacağın nefesler demek.",
    "Sigarasız ilk 72 saatten sonra tat ve koku duyun hızla canlanmaya başlar.",
    "Birbirimize destek olduğumuzda bırakmak çok daha kolay. Yalnız değilsin!"
  ];

  // Sigara bırakma kilometre taşı rozetleri
  const QUIT_BADGES = [
    {
      id: "first_step",
      minDays: 0,
      icon: "🌱",
      title: "İlk Karar",
      shortLabel: "İlk Gün",
      desc: "En zor adımı attın ve sigarasız yaşama merhaba dedin."
    },
    {
      id: "day_1",
      minDays: 1,
      icon: "💧",
      title: "İlk 24 Saat",
      shortLabel: "1+ Gün",
      desc: "Kandaki karbonmonoksit düzeyi hızla normale dönüyor."
    },
    {
      id: "day_3",
      minDays: 3,
      icon: "🌿",
      title: "Nikotin Arınması",
      shortLabel: "3+ Gün",
      desc: "Vücudun nikotinden arınıyor; tat ve koku duyun keskinleşiyor."
    },
    {
      id: "day_7",
      minDays: 7,
      icon: "🍃",
      title: "1 Hafta Özgürlük",
      shortLabel: "1 Hafta",
      desc: "En kritik ilk haftayı başarıyla geride bıraktın!"
    },
    {
      id: "day_14",
      minDays: 14,
      icon: "🌬️",
      title: "Ferah Nefes",
      shortLabel: "2 Hafta",
      desc: "Kan dolaşımın hızlanıyor, nefes kapasiten belirgin şekilde artıyor."
    },
    {
      id: "day_30",
      minDays: 30,
      icon: "✨",
      title: "1 Ay Zaferi",
      shortLabel: "1 Ay",
      desc: "Yeni alışkanlıkların güçlendi; öksürük ve yorgunluk azalıyor."
    },
    {
      id: "day_90",
      minDays: 90,
      icon: "💚",
      title: "Yeni Hayat",
      shortLabel: "3 Ay",
      desc: "Akciğerlerin kendini yeniliyor, artık gerçek bir özgürlük içindesin."
    },
    {
      id: "day_365",
      minDays: 365,
      icon: "🏆",
      title: "Temiz Nefes Efsanesi",
      shortLabel: "1 Yıl+",
      desc: "Tam 1 yıl! Topluluktaki herkese ilham veren bir kahramansın."
    },
    {
      id: "supporter",
      special: "supporter",
      icon: "🤝",
      title: "Topluluk Destekçisi",
      shortLabel: "Destekçi",
      desc: "Sohbette diğer üyelere destek vererek birilerinin krizini aşmasına yardım ettin."
    }
  ];

  // Bilimsel nefes egzersizi modları
  const BREATH_MODES = {
    "478": {
      label: "4-7-8",
      phases: [
        { cls: "inhale", label: "Nefes Al", sec: 4, guide: "Burnundan sessizce ve derince nefes al..." },
        { cls: "hold", label: "Tut", sec: 7, guide: "Nefesini göğsünü kasmadan nazikçe tut..." },
        { cls: "exhale", label: "Yavaşça Ver", sec: 8, guide: "Dudaklarını hafifçe büzüp ağzından yavaşça bırak..." }
      ]
    },
    box: {
      label: "4-4-4-4",
      phases: [
        { cls: "inhale", label: "Nefes Al", sec: 4, guide: "Burnundan dengeli şekilde nefes al..." },
        { cls: "hold", label: "Tut", sec: 4, guide: "Sakin kal, nefesini 4 saniye tut..." },
        { cls: "exhale", label: "Ver", sec: 4, guide: "Ağzından yumuşakça tüm havayı ver..." },
        { cls: "hold", label: "Bekle", sec: 4, guide: "Yeni nefese geçmeden önce kısa bir an dinlen..." }
      ]
    },
    calm: {
      label: "3-3-6",
      phases: [
        { cls: "inhale", label: "Nefes Al", sec: 3, guide: "Burnundan ferah bir nefes çek..." },
        { cls: "hold", label: "Tut", sec: 3, guide: "Kısa bir an durakla ve omuzlarını serbest bırak..." },
        { cls: "exhale", label: "Uzun Ver", sec: 6, guide: "Uzun ve rahatlatıcı bir nefesle stresi bırak..." }
      ]
    }
  };

  const GUEST_ADJECTIVES = [
    "Ferah", "Temiz", "Ozgur", "Sakin", "Guclu", "Umutlu", "Taze", "Dinc", "Huzurlu", "Kararli"
  ];
  const GUEST_NOUNS = [
    "Nefes", "Hava", "Ruzgar", "Sabah", "Bulut", "Deniz", "Yolcu", "Yaprak", "Bahar", "Gunes"
  ];

  const state = {
    user: null,
    activeTab: "chat",
    activeRoom: "general", // "general" | "premium" | "private_hub" | "private_room" | "dm"
    activeChannel: null,   // { type: "private_room"|"dm", id, title, meta, code, isAdminOversight }
    authMode: "guest",
    emailAction: "login",
    messages: [],
    premiumMessages: [],
    channelMessages: [],
    privateRooms: [],
    directChats: [],
    adminAllRooms: [],
    adminAllDms: [],
    members: [],
    bannedList: [],
    reportsList: [],
    pinnedAnnouncement: "",
    quoteIdx: 0,
    memberFilter: "all",
    memberSearch: "",
    replyTo: null,
    banTarget: null,
    unreadCount: 0,
    premiumUnreadCount: 0,
    lastRenderedMsgId: null,
    lastGeneralMsgId: null,
    lastPremiumMsgId: null,
    lastChannelMsgId: null,
    generalLoaded: false,
    premiumLoaded: false,
    channelLoaded: false,
    soundEnabled: localStorage.getItem("tn_sound_enabled") !== "0",
    lastSoundAt: 0,
    audioCtx: null,
    isAtBottom: true,
    hasGivenSupport: localStorage.getItem("tn_gave_support") === "1",
    // Nefes egzersizi durumu
    breathMode: "478",
    breathTimer: null,
    breathRunning: false,
    breathPhaseIdx: 0,
    breathSecLeft: 0,
    breathCycles: 0
  };

  const $ = (id) => document.getElementById(id);

  // ==========================================================================
  // YARDIMCI FONKSİYONLAR
  // ==========================================================================
  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getInitials(name) {
    const clean = String(name || "Ü").trim();
    return clean ? clean.charAt(0).toUpperCase() : "Ü";
  }

  function renderAvatarInner(nickname, photoURL) {
    const fallback = escapeHtml(getInitials(nickname));
    if (!photoURL) return fallback;
    return `<img class="avatar-img" src="${escapeHtml(photoURL)}" alt="${escapeHtml(nickname)}" onerror="this.parentElement.textContent='${fallback}';" />`;
  }

  // Seçilen görseli cihazda maks. 150x150 px ve maks. 30 KB Base64 JPEG metnine sıkıştır
  function compressImageToAvatarDataUrl(file, maxDim = 150, maxChars = 30 * 1024) {
    return new Promise((resolve, reject) => {
      if (!file || !String(file.type || "").startsWith("image/")) {
        reject(new Error("Lütfen geçerli bir görsel dosyası seçin."));
        return;
      }

      const img = new Image();
      const objUrl = URL.createObjectURL(file);

      img.onload = () => {
        try {
          const w = img.naturalWidth || img.width;
          const h = img.naturalHeight || img.height;
          if (!w || !h) throw new Error("Görsel okunamadı.");

          const side = Math.min(w, h);
          const sx = Math.floor((w - side) / 2);
          const sy = Math.floor((h - side) / 2);

          const renderAt = (dim, quality) => {
            const canvas = document.createElement("canvas");
            canvas.width = dim;
            canvas.height = dim;
            const ctx = canvas.getContext("2d");
            ctx.fillStyle = "#FFFFFF";
            ctx.fillRect(0, 0, dim, dim);
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = "high";
            ctx.drawImage(img, sx, sy, side, side, 0, 0, dim, dim);
            return canvas.toDataURL("image/jpeg", quality);
          };

          const baseDim = Math.min(maxDim, side);
          const attempts = [
            [baseDim, 0.68],
            [baseDim, 0.55],
            [baseDim, 0.42],
            [baseDim, 0.32],
            [Math.min(120, baseDim), 0.35],
            [Math.min(96, baseDim), 0.30]
          ];

          let result = "";
          for (const [dim, q] of attempts) {
            const candidate = renderAt(dim, q);
            result = candidate;
            if (candidate.length <= maxChars) break;
          }

          URL.revokeObjectURL(objUrl);
          if (!result || !result.startsWith("data:image/jpeg;base64,") || result.length > maxChars) {
            reject(new Error("Görsel 30 KB altına sıkıştırılamadı; daha sade bir fotoğraf deneyin."));
            return;
          }
          resolve(result);
        } catch (err) {
          URL.revokeObjectURL(objUrl);
          reject(err);
        }
      };

      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        reject(new Error("Seçilen görsel açılamadı."));
      };

      img.src = objUrl;
    });
  }

  function renderProfileAvatarPreview() {
    const u = state.user;
    const prev = $("profile-avatar-preview");
    const removeBtn = $("btn-remove-photo");
    if (!u || !prev) return;
    if (u.photoURL) {
      prev.innerHTML = renderAvatarInner(u.nickname, u.photoURL);
      prev.style.background = "transparent";
      if (removeBtn) removeBtn.classList.remove("hidden");
    } else {
      prev.textContent = getInitials(u.nickname);
      prev.style.background = u.avatarColor || "#0B8F6C";
      if (removeBtn) removeBtn.classList.add("hidden");
    }
  }

  function getLivePhotoUrl(uid, fallbackUrl) {
    const found = state.members.find((x) => x.uid === uid);
    return (found && found.photoURL) || fallbackUrl || "";
  }

  function isBlockedUid(uid) {
    return Boolean(state.user && Array.isArray(state.user.blockedUids) && state.user.blockedUids.includes(uid));
  }

  function generateFriendlyNickname(prefix) {
    if (prefix) {
      return prefix + "_" + Math.floor(100 + Math.random() * 900);
    }
    const adj = GUEST_ADJECTIVES[Math.floor(Math.random() * GUEST_ADJECTIVES.length)];
    const noun = GUEST_NOUNS[Math.floor(Math.random() * GUEST_NOUNS.length)];
    const num = Math.floor(10 + Math.random() * 89);
    return `${adj}${noun}${num}`;
  }

  function getBadgeForDays(days) {
    if (typeof days !== "number" || Number.isNaN(days) || days < 0) return null;
    const dayBadges = QUIT_BADGES.filter((b) => typeof b.minDays === "number");
    let current = dayBadges[0];
    for (const b of dayBadges) {
      if (days >= b.minDays) current = b;
    }
    return current;
  }

  function getNextBadgeForDays(days) {
    const dayBadges = QUIT_BADGES.filter((b) => typeof b.minDays === "number");
    if (typeof days !== "number" || Number.isNaN(days) || days < 0) return dayBadges[0];
    for (const b of dayBadges) {
      if (days < b.minDays) return b;
    }
    return null;
  }

  function formatTime(ms) {
    const d = new Date(ms || Date.now());
    return d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
  }

  function formatDateLabel(ms) {
    const d = new Date(ms || Date.now());
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const target = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const diffDays = Math.round((today - target) / 86400000);
    if (diffDays === 0) return "Bugün";
    if (diffDays === 1) return "Dün";
    return d.toLocaleDateString("tr-TR", { day: "numeric", month: "long" });
  }

  function formatDaysBadge(days) {
    if (typeof days !== "number" || Number.isNaN(days) || days < 0) return "";
    const badge = getBadgeForDays(days);
    if (!badge) return "";
    if (days === 0) {
      return `<span class="days-badge" title="${escapeHtml(badge.title)}">${badge.icon} İlk Gün</span>`;
    }
    return `<span class="days-badge" title="${escapeHtml(badge.title)} — ${days} gündür sigarasız">${badge.icon} ${days} Gün</span>`;
  }

  function isUserOnline(m) {
    if (!m) return false;
    if (m.uid === (state.user && state.user.uid)) return true;
    const recentThreshold = Date.now() - 1000 * 60 * 2; // Son 2 dakika içinde aktif (Presence)
    return Boolean(m.online && (!m.lastSeen || m.lastSeen >= recentThreshold));
  }

  function formatLastSeen(m) {
    if (isUserOnline(m)) return "Çevrimiçi";
    if (!m.lastSeen) return "Çevrimdışı";
    const mins = Math.max(1, Math.floor((Date.now() - m.lastSeen) / 60000));
    if (mins < 60) return `${mins} dk önce`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs} sa önce`;
    return `${Math.floor(hrs / 24)} gün önce`;
  }

  function vibrate(ms) {
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.vibrate === "function") {
        window.AndroidBridge.vibrate(ms);
        return;
      }
      if (navigator.vibrate) navigator.vibrate(ms);
    } catch (_) {}
  }

  // Hafif, göz/kulak yormayan iki tonlu bildirim sesi (Web Audio API — harici dosya gerektirmez)
  function unlockAudioContext() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!state.audioCtx) state.audioCtx = new AudioCtx();
      if (state.audioCtx.state === "suspended") state.audioCtx.resume().catch(() => {});
      return state.audioCtx;
    } catch (_) {
      return null;
    }
  }

  function playIncomingMessageSound(force = false) {
    if (!force) {
      if (!state.soundEnabled) return;
      if (document.hidden) return;
      const now = Date.now();
      if (now - state.lastSoundAt < 1200) return;
      state.lastSoundAt = now;
    }
    try {
      const ctx = unlockAudioContext();
      if (!ctx) return;
      const t = ctx.currentTime;

      // 1. yumuşak nota (D5 - 587 Hz)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(587.33, t);
      gain1.gain.setValueAtTime(0.0001, t);
      gain1.gain.exponentialRampToValueAtTime(0.075, t + 0.015);
      gain1.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(t);
      osc1.stop(t + 0.15);

      // 2. yumuşak nota (A5 - 880 Hz)
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(880, t + 0.075);
      gain2.gain.setValueAtTime(0.0001, t + 0.075);
      gain2.gain.exponentialRampToValueAtTime(0.065, t + 0.09);
      gain2.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(t + 0.075);
      osc2.stop(t + 0.26);
    } catch (_) {}
  }

  function shouldNotifyMessage(msg) {
    if (!msg || !state.user) return false;
    if (msg.uid === state.user.uid) return false; // Kendi mesajlarında asla ses çalmaz
    if (isBlockedUid(msg.uid)) return false;      // Engellenen kişilerin mesajlarında ses çalmaz
    return true;
  }

  function renderSoundToggle() {
    const label = $("sound-toggle-label");
    if (label) {
      label.textContent = state.soundEnabled ? "🔔 Açık" : "🔕 Kapalı";
    }
  }

  function renderPushStatus(status) {
    const label = $("push-status-label");
    if (!label) return;
    if (status === "fcm_active") label.textContent = "✅ FCM Aktif";
    else if (status === "local_only") label.textContent = "🔔 Sistem Bildirimi";
    else if (status === "needs_vapid") label.textContent = "⚠️ VAPID Gerekli";
    else if (status === "denied") label.textContent = "🚫 İzin Reddedildi";
    else label.textContent = "İzin İste";
  }

  function showBackgroundSystemNotification(title, body) {
    // 1) Android WebView yerel sistem bildirimi
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.showLocalNotification === "function") {
        window.AndroidBridge.showLocalNotification(title, body);
        return;
      }
    } catch (_) {}

    // 2) Web / PWA sistem bildirimi
    try {
      if (typeof window.Notification !== "undefined" && window.Notification.permission === "granted") {
        if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
          navigator.serviceWorker.ready.then((reg) => {
            reg.showNotification(title, {
              body,
              icon: "./assets/icon-192.png",
              tag: "temiz-nefes-msg",
              renotify: true
            });
          }).catch(() => {});
        } else {
          new window.Notification(title, { body, icon: "./assets/icon-192.png" });
        }
      }
    } catch (_) {}
  }

  function notifyIncomingMessage(msg, roomLabel) {
    if (!shouldNotifyMessage(msg)) return;
    if (document.hidden) {
      // Uygulama arka plandayken sistem bildirimi göster
      const title = `${msg.nickname || "Üye"} • ${roomLabel || "Temiz Nefes"}`;
      const body = String(msg.text || "Yeni mesaj").slice(0, 140);
      showBackgroundSystemNotification(title, body);
    } else {
      // Uygulama ön plandayken hafif bildirim sesi çal
      playIncomingMessageSound();
    }
  }

  async function setupPushNotifications(interactive = false) {
    const res = await window.TemizNefesBackend.initPushNotifications(interactive);
    renderPushStatus(res && res.status);
    if (interactive && res && res.message) {
      showToast(res.message, res.status === "fcm_active" ? "success" : (res.status === "denied" ? "warn" : "info"));
    }
  }

  function showToast(message, type = "info") {
    const container = $("toast-container");
    if (!container) return;
    const el = document.createElement("div");
    el.className = `toast toast-${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateY(-8px)";
      el.style.transition = "all 0.2s ease";
      setTimeout(() => el.remove(), 220);
    }, 3200);
  }

  function friendlyAuthError(err) {
    const code = (err && err.code) || "";
    const map = {
      "auth/invalid-email": "Geçerli bir e-posta adresi girin.",
      "auth/user-not-found": "Bu e-posta ile kayıtlı hesap bulunamadı.",
      "auth/wrong-password": "Şifre hatalı.",
      "auth/invalid-credential": "E-posta veya şifre hatalı.",
      "auth/email-already-in-use": "Bu e-posta adresi zaten kayıtlı.",
      "auth/weak-password": "Şifre en az 6 karakter olmalıdır.",
      "auth/operation-not-allowed": "Bu giriş yöntemi Firebase Console üzerinde henüz aktif edilmemiş.",
      "auth/network-request-failed": "İnternet bağlantısı kurulamadı. Lütfen bağlantınızı kontrol edin."
    };
    return map[code] || (err && err.message) || "İşlem sırasında bir hata oluştu.";
  }

  // ==========================================================================
  // TEMA YÖNETİMİ
  // ==========================================================================
  function applyTheme(theme) {
    const t = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", t);
    localStorage.setItem("tn_theme", t);
    $("icon-moon").classList.toggle("hidden", t === "dark");
    $("icon-sun").classList.toggle("hidden", t !== "dark");
    const themeLabel = $("theme-toggle-label");
    if (themeLabel) {
      themeLabel.textContent = t === "dark" ? "Açık Moda Geç" : "Koyu Moda Geç";
    }
    const meta = $("meta-theme-color");
    if (meta) meta.setAttribute("content", t === "dark" ? "#0A1312" : "#F2F7F5");
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.setTheme === "function") {
        window.AndroidBridge.setTheme(t);
      }
    } catch (_) {}
  }

  // ==========================================================================
  // MODAL YÖNETİMİ VE ANDROID GERİ TUŞU
  // ==========================================================================
  function openModal(id) {
    const el = $(id);
    if (!el) return;
    el.classList.remove("hidden");
  }

  function closeModal(id) {
    const el = $(id);
    if (!el) return;
    el.classList.add("hidden");
    if (id === "modal-sos") stopBreathGuide();
  }

  function closeAnyOpenModal() {
    const openBackdrop = document.querySelector(".modal-backdrop:not(.hidden)");
    if (openBackdrop) {
      closeModal(openBackdrop.id);
      return true;
    }
    return false;
  }

  window.__handleAndroidBack = function () {
    if (closeAnyOpenModal()) return true;
    if (state.replyTo) {
      clearReply();
      return true;
    }
    if (state.activeTab === "chat" && (state.activeRoom === "private_room" || state.activeRoom === "dm")) {
      switchRoom("private_hub");
      return true;
    }
    if (state.activeTab === "members") {
      switchTab("chat");
      return true;
    }
    return false;
  };

  // ==========================================================================
  // SEKME VE DUYURU BANDI
  // ==========================================================================
  function switchTab(tab) {
    state.activeTab = tab;
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const isMatch = btn.dataset.tab === tab;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-selected", String(isMatch));
    });
    $("view-chat").classList.toggle("active", tab === "chat");
    $("view-members").classList.toggle("active", tab === "members");

    if (tab === "chat") {
      if (state.activeRoom === "general") state.unreadCount = 0;
      else state.premiumUnreadCount = 0;
      updateUnreadBadge();
      scrollChatToBottom(false);
    }
  }

  function hasPremiumAccess() {
    return Boolean(state.user && (state.user.isPremium || state.user.isAdmin));
  }

  function getActiveMessagesList() {
    if (state.activeRoom === "premium") return state.premiumMessages;
    if (state.activeRoom === "private_room" || state.activeRoom === "dm") return state.channelMessages;
    return state.messages;
  }

  function getTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function getPledgeDates() {
    try {
      const arr = JSON.parse(localStorage.getItem("tn_pledge_dates") || "[]");
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function renderPledgeCard() {
    const dates = getPledgeDates();
    const today = getTodayKey();
    const pledgedToday = dates.includes(today);
    const card = $("pledge-card");
    const btn = $("btn-daily-pledge");
    if (!card || !btn) return;

    card.classList.toggle("pledged", pledgedToday);
    if (pledgedToday) {
      $("pledge-title").textContent = "✅ Bugünkü Sözünü Verdin!";
      $("pledge-sub").textContent = `Harikasın! Toplam ${dates.length} gün temiz nefes sözü verdin.`;
      btn.textContent = "Söz Verildi 💚";
      btn.disabled = true;
    } else {
      $("pledge-title").textContent = "🌿 Bugünkü Temiz Nefes Sözün";
      $("pledge-sub").textContent = dates.length > 0
        ? `Şimdiye kadar ${dates.length} gün söz verdin. Bugün de yenile!`
        : "Kendine bugünü sigarasız geçireceğine söz ver.";
      btn.textContent = "Bugün İçmeyeceğim ✓";
      btn.disabled = false;
    }
  }

  function switchRoom(room) {
    if (room !== "private_room" && room !== "dm") {
      window.TemizNefesBackend.unsubscribeActiveChannel();
      state.activeChannel = null;
      state.channelMessages = [];
    }

    state.activeRoom = room;
    clearReply();

    const activePill = (room === "private_room" || room === "dm") ? "private_hub" : room;
    document.querySelectorAll("[data-room]").forEach((btn) => {
      const match = btn.dataset.room === activePill;
      btn.classList.toggle("active", match);
      btn.setAttribute("aria-selected", String(match));
    });

    const isPremRoom = room === "premium";
    const isHub = room === "private_hub";
    const isSubChat = room === "private_room" || room === "dm";
    const locked = isPremRoom && !hasPremiumAccess();

    $("premium-lock-gate").classList.toggle("hidden", !locked);
    $("private-hub-view").classList.toggle("hidden", !isHub);
    $("private-chat-header").classList.toggle("hidden", !isSubChat);

    const hideFeed = locked || isHub;
    $("chat-messages").classList.toggle("hidden", hideFeed);
    $("chat-composer").classList.toggle("hidden", hideFeed);
    $("chat-messages").classList.toggle("is-premium-room", isPremRoom && !locked);

    if (isSubChat && state.activeChannel) {
      $("private-chat-title").textContent = state.activeChannel.title;
      $("private-chat-meta").textContent = state.activeChannel.meta;
      $("admin-spy-badge").classList.toggle("hidden", !state.activeChannel.isAdminOversight);
      const hasCode = Boolean(state.activeChannel.code);
      $("btn-copy-room-code").classList.toggle("hidden", !hasCode);
      if (hasCode) $("active-room-code").textContent = state.activeChannel.code;
      $("chat-input").placeholder = state.activeChannel.type === "dm"
        ? `${state.activeChannel.title} kişisine özel mesaj yaz...`
        : `${state.activeChannel.title} odasına yaz...`;
    } else {
      $("chat-input").placeholder = isPremRoom
        ? "👑 Premium Odaya mesaj yaz..."
        : "Bir mesaj yaz...";
    }

    if (isHub) {
      renderPrivateHub();
    } else if (!hideFeed) {
      if (isPremRoom) state.premiumUnreadCount = 0;
      else if (room === "general") state.unreadCount = 0;
      updateUnreadBadge();
      state.lastRenderedMsgId = null;
      renderMessages();
      scrollChatToBottom(false);
    }
  }

  function openPrivateRoomChannel(roomObj, isAdminOversight = false) {
    if (!roomObj || !roomObj.id) return;
    state.activeChannel = {
      type: "private_room",
      id: roomObj.id,
      title: `🚪 ${roomObj.name}`,
      meta: roomObj.desc || `Kurucu: ${roomObj.creatorName || "Üye"} • ${(roomObj.memberUids || []).length} üye`,
      code: roomObj.code || "",
      isAdminOversight
    };
    state.channelMessages = [];
    state.channelLoaded = false;
    state.lastChannelMsgId = null;
    switchTab("chat");
    switchRoom("private_room");
    window.TemizNefesBackend.subscribeChannelMessages("private_room", roomObj.id, (msgs) => {
      const list = msgs || [];
      const newest = list[list.length - 1];
      if (state.channelLoaded && newest && newest.id !== state.lastChannelMsgId && shouldNotifyMessage(newest)) {
        notifyIncomingMessage(newest, roomObj.name || "Özel Oda");
      }
      state.channelLoaded = true;
      state.lastChannelMsgId = newest ? newest.id : null;
      state.channelMessages = list;
      if (state.activeRoom === "private_room") renderMessages();
    });
  }

  function getDmPartnerName(dm) {
    if (!dm || !state.user) return "Özel Mesaj";
    const names = dm.participantNames || {};
    const parts = Array.isArray(dm.participants) ? dm.participants : [];
    const otherUid = parts.find((p) => p !== state.user.uid);
    if (otherUid && names[otherUid]) return names[otherUid];
    return parts.map((p) => names[p] || p.slice(0, 6)).join(" ↔ ");
  }

  function openDirectChatChannel(dmObj, isAdminOversight = false) {
    if (!dmObj || !dmObj.id) return;
    const names = dmObj.participantNames || {};
    const parts = Array.isArray(dmObj.participants) ? dmObj.participants : [];
    const title = isAdminOversight
      ? `✉️ ${parts.map((p) => names[p] || p.slice(0, 6)).join(" ↔ ")}`
      : `✉️ ${getDmPartnerName(dmObj)}`;

    state.activeChannel = {
      type: "dm",
      id: dmObj.id,
      title,
      meta: isAdminOversight ? "Yönetici Denetim Görünümü (1'e 1 DM)" : "Birebir Özel Mesaj (DM)",
      code: "",
      isAdminOversight
    };
    state.channelMessages = [];
    state.channelLoaded = false;
    state.lastChannelMsgId = null;
    switchTab("chat");
    switchRoom("dm");
    window.TemizNefesBackend.subscribeChannelMessages("dm", dmObj.id, (msgs) => {
      const list = msgs || [];
      const newest = list[list.length - 1];
      if (state.channelLoaded && newest && newest.id !== state.lastChannelMsgId && shouldNotifyMessage(newest)) {
        notifyIncomingMessage(newest, "Özel Mesaj");
      }
      state.channelLoaded = true;
      state.lastChannelMsgId = newest ? newest.id : null;
      state.channelMessages = list;
      if (state.activeRoom === "dm") renderMessages();
    });
  }

  function renderPrivateHub() {
    const dmListEl = $("dm-list");
    const roomsListEl = $("private-rooms-list");
    const totalCount = state.directChats.length + state.privateRooms.length;
    const hubBadge = $("private-hub-count");
    if (hubBadge) {
      hubBadge.textContent = String(totalCount);
      hubBadge.classList.toggle("hidden", totalCount === 0);
    }

    $("private-rooms-count-label").textContent = `${state.privateRooms.length} oda`;

    if (!state.directChats.length) {
      dmListEl.innerHTML = `<div class="empty-mini">Henüz özel mesajlaşman yok. ${hasPremiumAccess() ? "Üyeler sekmesinden dilediğin kişiye ✉️ Mesaj atabilirsin." : "Yeni özel mesaj başlatmak için Premium üyelik gerekir."}</div>`;
    } else {
      dmListEl.innerHTML = state.directChats.map((dm, idx) => {
        const partner = getDmPartnerName(dm);
        return `
          <button type="button" class="hub-card" data-action="open-dm" data-dm-idx="${idx}">
            <div class="hub-card-main">
              <div class="hub-card-icon">${escapeHtml(getInitials(partner))}</div>
              <div class="hub-card-info">
                <span class="hub-card-title">${escapeHtml(partner)}</span>
                <span class="hub-card-sub">${escapeHtml(dm.lastMessage || "Sohbete başla...")}</span>
              </div>
            </div>
            <span class="muted-small">${dm.lastMessageAt ? formatTime(dm.lastMessageAt) : ""} ›</span>
          </button>`;
      }).join("");
    }

    if (!state.privateRooms.length) {
      roomsListEl.innerHTML = `<div class="empty-mini">Henüz katıldığın bir özel oda yok. ${hasPremiumAccess() ? "Yukarıdan kendi özel odanı açabilir veya kodla katılabilirsin." : "Bir davet kodun varsa 'Kodla Katıl' ile girebilirsin."}</div>`;
    } else {
      roomsListEl.innerHTML = state.privateRooms.map((r, idx) => `
        <button type="button" class="hub-card" data-action="open-private-room" data-room-idx="${idx}">
          <div class="hub-card-main">
            <div class="hub-card-icon is-gold">🚪</div>
            <div class="hub-card-info">
              <span class="hub-card-title">${escapeHtml(r.name)}</span>
              <span class="hub-card-sub">${escapeHtml(r.lastMessage || r.desc || "Özel destek odası")} • Kod: ${escapeHtml(r.code)}</span>
            </div>
          </div>
          <span class="muted-small">${(r.memberUids || []).length} üye ›</span>
        </button>`).join("");
    }
  }

  function renderAdminOversight() {
    const roomsEl = $("admin-all-rooms-list");
    const dmsEl = $("admin-all-dms-list");
    if (!roomsEl || !dmsEl) return;

    $("admin-all-rooms-count").textContent = `${state.adminAllRooms.length} oda`;
    $("admin-all-dms-count").textContent = `${state.adminAllDms.length} konuşma`;

    if (!state.adminAllRooms.length) {
      roomsEl.innerHTML = `<div class="empty-mini">Henüz oluşturulmuş özel oda yok.</div>`;
    } else {
      roomsEl.innerHTML = state.adminAllRooms.map((r, idx) => `
        <div class="banned-item">
          <div class="banned-item-info">
            <span class="banned-item-name">🚪 ${escapeHtml(r.name)} <span class="muted-small">(Kod: ${escapeHtml(r.code)})</span></span>
            <span class="banned-item-meta">Kurucu: ${escapeHtml(r.creatorName || "Üye")} • ${(r.memberUids || []).length} üye • "${escapeHtml(r.lastMessage || "—")}"</span>
          </div>
          <div class="member-actions">
            <button type="button" class="btn-unban" data-action="admin-inspect-room" data-idx="${idx}">👁️ İncele</button>
            <button type="button" class="admin-action-btn" data-action="admin-delete-room" data-idx="${idx}">Sil</button>
          </div>
        </div>`).join("");
    }

    if (!state.adminAllDms.length) {
      dmsEl.innerHTML = `<div class="empty-mini">Henüz birebir özel mesajlaşma yok.</div>`;
    } else {
      dmsEl.innerHTML = state.adminAllDms.map((dm, idx) => {
        const names = dm.participantNames || {};
        const pair = (dm.participants || []).map((p) => names[p] || p.slice(0, 6)).join(" ↔ ");
        return `
          <div class="banned-item">
            <div class="banned-item-info">
              <span class="banned-item-name">✉️ ${escapeHtml(pair)}</span>
              <span class="banned-item-meta">"${escapeHtml(dm.lastMessage || "Henüz mesaj yok")}"</span>
            </div>
            <button type="button" class="btn-unban" data-action="admin-inspect-dm" data-idx="${idx}">👁️ İncele</button>
          </div>`;
      }).join("");
    }
  }

  function updateUnreadBadge() {
    const badge = $("unread-badge");
    const total = state.unreadCount + (hasPremiumAccess() ? state.premiumUnreadCount : 0);
    if (badge) {
      if (total > 0 && state.activeTab !== "chat") {
        badge.textContent = total > 99 ? "99+" : String(total);
        badge.classList.remove("hidden");
      } else {
        badge.classList.add("hidden");
      }
    }

    const premBadge = $("premium-unread-badge");
    if (premBadge) {
      if (hasPremiumAccess() && state.premiumUnreadCount > 0 && !(state.activeTab === "chat" && state.activeRoom === "premium")) {
        premBadge.textContent = state.premiumUnreadCount > 99 ? "99+" : String(state.premiumUnreadCount);
        premBadge.classList.remove("hidden");
      } else {
        premBadge.classList.add("hidden");
      }
    }
  }

  function renderAnnouncement() {
    const bar = $("announcement-bar");
    const textEl = $("announcement-text");
    const iconEl = $("announcement-icon");
    const nextBtn = $("btn-announcement-next");

    if (state.pinnedAnnouncement) {
      bar.classList.add("is-pinned");
      iconEl.textContent = "📢";
      textEl.textContent = state.pinnedAnnouncement;
      nextBtn.classList.add("hidden");
    } else {
      bar.classList.remove("is-pinned");
      iconEl.textContent = "🌿";
      textEl.textContent = MOTIVATION_QUOTES[state.quoteIdx % MOTIVATION_QUOTES.length];
      nextBtn.classList.remove("hidden");
    }
  }

  // ==========================================================================
  // ROZET İKONU & ROZETLERİM MODALI
  // ==========================================================================
  function renderJourneyStrip() {
    const u = state.user;
    if (!u) return;
    const current = getBadgeForDays(u.smokeFreeDays);
    const iconEl = $("header-badge-icon");
    if (iconEl) {
      iconEl.textContent = current ? current.icon : "🏅";
    }
  }

  function renderBadgesModal() {
    const u = state.user;
    if (!u) return;
    renderPledgeCard();
    const days = typeof u.smokeFreeDays === "number" ? u.smokeFreeDays : null;
    const current = getBadgeForDays(days);
    const next = getNextBadgeForDays(days);

    let unlockedCount = 0;
    QUIT_BADGES.forEach((b) => {
      if (b.special === "supporter") {
        if (state.hasGivenSupport) unlockedCount += 1;
      } else if (days !== null && days >= b.minDays) {
        unlockedCount += 1;
      }
    });

    if (current) {
      $("badge-hero-icon").textContent = current.icon;
      $("badge-hero-days").textContent = days === 0 ? "Sigarasız İlk Gün" : `${days} Gündür Sigarasız`;
      $("badge-hero-name").textContent = current.title;
      $("badge-hero-desc").textContent = current.desc;
    } else {
      $("badge-hero-icon").textContent = "🌱";
      $("badge-hero-days").textContent = "Sigarasız Gün Belirlenmedi";
      $("badge-hero-name").textContent = "Yolculuğa Hazır";
      $("badge-hero-desc").textContent = "Profilinden sigarasız gün sayını girerek rozetlerini açabilir ve toplulukla paylaşabilirsin.";
    }

    $("badge-unlocked-count").textContent = `${unlockedCount} / ${QUIT_BADGES.length} Rozet`;
    const pct = Math.round((unlockedCount / QUIT_BADGES.length) * 100);
    $("badge-progress-fill").style.width = pct + "%";

    if (next) {
      const rem = days === null ? next.minDays : Math.max(1, next.minDays - days);
      $("badge-next-label").textContent = days === null
        ? `İlk rozet: ${next.title}`
        : `Sonraki: ${next.title} (${rem} gün kaldı)`;
    } else {
      $("badge-next-label").textContent = "Tüm kilometre taşları tamamlandı!";
    }

    $("badges-grid").innerHTML = QUIT_BADGES.map((b) => {
      const isUnlocked = b.special === "supporter"
        ? state.hasGivenSupport
        : (days !== null && days >= b.minDays);
      const pillText = isUnlocked
        ? "Kazanıldı ✓"
        : (b.special === "supporter" ? "Destek ver" : `${b.minDays}. Gün`);

      return `
        <div class="badge-card ${isUnlocked ? "unlocked" : "locked"}">
          <div class="badge-card-top">
            <span class="badge-card-icon" aria-hidden="true">${b.icon}</span>
            <span class="badge-state-pill">${pillText}</span>
          </div>
          <div class="badge-card-title">${escapeHtml(b.title)}</div>
          <div class="badge-card-desc">${escapeHtml(b.desc)}</div>
        </div>`;
    }).join("");
  }

  // ==========================================================================
  // ÜST BAŞLIK, SOHBET VE ÜYELER RENDER
  // ==========================================================================
  function renderHeaderUser() {
    const u = state.user;
    if (!u) return;

    const avatar = $("header-avatar");
    if (u.photoURL) {
      avatar.innerHTML = `<img class="avatar-img" src="${escapeHtml(u.photoURL)}" alt="${escapeHtml(u.nickname)}" />`;
      avatar.style.background = "transparent";
    } else {
      avatar.textContent = getInitials(u.nickname);
      avatar.style.background = u.avatarColor || "#0B8F6C";
    }
    $("header-nickname").textContent = u.nickname;

    const connBadge = $("connection-badge");
    connBadge.classList.remove("is-demo");
    $("header-subtitle").textContent = "Canlı Sigarasız Topluluk";

    const isAdmin = Boolean(u.isAdmin);
    const isPrem = Boolean(u.isPremium);
    const canPrem = hasPremiumAccess();

    $("btn-admin-panel").classList.toggle("hidden", !isAdmin);
    $("profile-admin-status").textContent = isAdmin ? "admin (Yönetici)" : "user (Üye)";
    $("profile-admin-status").classList.toggle("is-admin", isAdmin);

    const rulesBtn = $("btn-open-rules");
    if (rulesBtn) {
      rulesBtn.classList.toggle("needs-accept", !u.rulesAccepted && !isAdmin);
    }

    // Premium durum göstergeleri
    $("premium-room-lock").classList.toggle("hidden", canPrem);
    $("profile-premium-status").textContent = isPrem ? "👑 Premium Üye" : (isAdmin ? "👑 Admin Erişimi" : "Standart Üye");
    $("profile-premium-status").classList.toggle("is-premium", canPrem);

    if (state.activeRoom === "premium") {
      const locked = !canPrem;
      $("premium-lock-gate").classList.toggle("hidden", !locked);
      $("chat-messages").classList.toggle("hidden", locked);
      $("chat-composer").classList.toggle("hidden", locked);
      $("chat-messages").classList.toggle("is-premium-room", !locked);
    }

    syncComposerLockState();
    renderJourneyStrip();
  }

  function isUserMuted(u) {
    return Boolean(u && !u.isAdmin && u.mutedUntil && u.mutedUntil > Date.now());
  }

  function formatMuteRemaining(untilMs) {
    const totalMins = Math.max(1, Math.ceil((untilMs - Date.now()) / 60000));
    if (totalMins < 60) return `${totalMins} dk`;
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    return mins > 0 ? `${hrs} sa ${mins} dk` : `${hrs} saat`;
  }

  function canUserSendMessages() {
    if (!state.user) return false;
    if (state.user.isAdmin) return true;
    if (!state.user.rulesAccepted) return false;
    if (isUserMuted(state.user)) return false;
    return true;
  }

  function syncComposerLockState() {
    const u = state.user;
    const bar = $("composer-lock-bar");
    const textEl = $("composer-lock-text");
    const openRulesBtn = $("btn-composer-open-rules");
    const input = $("chat-input");
    const sendBtn = $("btn-send-msg");
    if (!u || !bar || !input) return;

    const isHiddenRoom = state.activeRoom === "private_hub" || (state.activeRoom === "premium" && !hasPremiumAccess());
    if (isHiddenRoom) {
      bar.classList.add("hidden");
      return;
    }

    if (!u.rulesAccepted && !u.isAdmin) {
      bar.classList.remove("hidden", "is-muted");
      textEl.textContent = "🛡️ Mesaj yazabilmek için Yasal Uyarı ve Topluluk Kurallarını onaylamanız gerekir.";
      openRulesBtn.classList.remove("hidden");
      input.disabled = true;
      input.placeholder = "Önce Topluluk Kurallarını onaylayın...";
      sendBtn.disabled = true;
    } else if (isUserMuted(u)) {
      const remLabel = formatMuteRemaining(u.mutedUntil);
      bar.classList.remove("hidden");
      bar.classList.add("is-muted");
      textEl.textContent = `🔇 ${u.muteReason || "Kural ihlali"} nedeniyle susturuldunuz (Kalan: ${remLabel}).`;
      openRulesBtn.classList.add("hidden");
      input.disabled = true;
      input.placeholder = "Susturma süresi bitene kadar mesaj yazamazsınız.";
      sendBtn.disabled = true;
    } else {
      bar.classList.add("hidden");
      bar.classList.remove("is-muted");
      input.disabled = false;
      updateComposerState();
    }
  }

  function openRulesModal() {
    const accepted = Boolean(state.user && (state.user.rulesAccepted || state.user.isAdmin));
    $("rules-accept-area").classList.toggle("hidden", accepted);
    $("rules-accepted-badge").classList.toggle("hidden", !accepted);
    $("rules-agree-checkbox").checked = false;
    $("btn-accept-rules").disabled = true;
    openModal("modal-rules");
  }

  function renderMessages() {
    const feed = $("chat-messages");
    if (!feed || !state.user) return;
    if (state.activeRoom === "premium" && !hasPremiumAccess()) return;

    const isAdmin = Boolean(state.user.isAdmin);
    const rawMsgs = getActiveMessagesList();
    // Kişisel engelleme listesindeki kullanıcıların mesajlarını gizle (Admin denetim modunda gizlemez)
    const isAdminSpy = Boolean(state.activeChannel && state.activeChannel.isAdminOversight);
    const msgs = isAdminSpy ? rawMsgs : rawMsgs.filter((m) => !isBlockedUid(m.uid));

    if (!msgs.length) {
      if (state.activeRoom === "premium") {
        feed.innerHTML = `<div class="chat-empty">👑 Premium Oda henüz sessiz. İlk mesajı göndererek ayrıcalıklı sohbeti başlat!</div>`;
      } else if (state.activeRoom === "private_room" || state.activeRoom === "dm") {
        feed.innerHTML = `<div class="chat-empty">🔐 Özel sohbet hazır. İlk mesajı gönderebilirsin!</div>`;
      } else {
        feed.innerHTML = `<div class="chat-empty">🌿 Sohbet henüz sessiz. İlk selamı vererek topluluğa enerji katabilirsin!</div>`;
      }
      return;
    }

    const wasAtBottom = isNearBottom(feed);
    const prevLastId = state.lastRenderedMsgId;
    const newest = msgs[msgs.length - 1];
    const hasNewIncoming = prevLastId && newest && newest.id !== prevLastId && newest.uid !== state.user.uid;

    let html = "";
    let lastDateStr = "";

    for (const m of msgs) {
      const dateStr = formatDateLabel(m.createdAt);
      if (dateStr !== lastDateStr) {
        html += `<div class="date-divider">${escapeHtml(dateStr)}</div>`;
        lastDateStr = dateStr;
      }

      const isOwn = m.uid === state.user.uid;
      const isSos = m.type === "sos";
      const isMilestone = m.type === "milestone";
      const supported = Array.isArray(m.supportedBy) && m.supportedBy.includes(state.user.uid);
      const count = m.supportCount || 0;

      const replyHtml = m.replyTo
        ? `<div class="msg-reply-quote"><strong>${escapeHtml(m.replyTo.nickname)}</strong><span>${escapeHtml(m.replyTo.text)}</span></div>`
        : "";

      const tagHtml = isSos
        ? `<div class="sos-tag">🌬️ Kriz Anı — Destek İstiyor</div>`
        : (isMilestone ? `<div class="milestone-tag">🏅 Başarı & Rozet Paylaşımı</div>` : "");

      let moderationButtonsHtml = "";
      // Her kullanıcı kendi mesajını silebilir; Admin herhangi bir mesajı silebilir
      if (isOwn || isAdmin) {
        moderationButtonsHtml += `
          <button type="button" class="${isAdmin && !isOwn ? "admin-action-btn" : "msg-action-chip"}" data-action="delete-msg" data-msg-id="${escapeHtml(m.id)}" title="Mesajı Sil">
            Sil
          </button>`;
      }
      if (isAdmin && !isOwn && !m.isAdmin) {
        moderationButtonsHtml += `
          <button type="button" class="admin-action-btn mute-violation" data-action="violation-delete-mute" data-msg-id="${escapeHtml(m.id)}" data-uid="${escapeHtml(m.uid)}" data-nickname="${escapeHtml(m.nickname)}" title="Mesajı sil ve kullanıcıyı 24 saat sustur">
            Kural İhlali Nedeniyle Sil &amp; 24 Saat Sustur
          </button>
          <button type="button" class="admin-action-btn ban-solid" data-action="ban-from-msg" data-uid="${escapeHtml(m.uid)}" data-device-id="${escapeHtml(m.deviceId || "")}" data-nickname="${escapeHtml(m.nickname)}" title="Kullanıcıyı Yasakla (Ban)">
            Banla
          </button>`;
      }

      const personalButtonsHtml = (!isOwn && !m.isAdmin)
        ? `<button type="button" class="msg-action-chip" data-action="block-user-msg" data-uid="${escapeHtml(m.uid)}" data-nickname="${escapeHtml(m.nickname)}" title="Bu kullanıcıyı kendin için engelle">Kullanıcıyı Engelle</button>
           ${!isAdmin ? `<button type="button" class="msg-action-chip" data-action="report-msg" data-msg-id="${escapeHtml(m.id)}" title="Uygunsuz mesajı şikayet et">Şikayet Et</button>` : ""}`
        : "";

      const supportLabel = isSos
        ? (count > 0 ? `💚 Yanındayım (${count})` : "💚 Yanındayım")
        : (isMilestone
          ? (count > 0 ? `👏 Tebrikler (${count})` : "👏 Tebrikler")
          : (count > 0 ? `💚 ${count}` : "💚"));

      const bubbleClass = isSos ? "is-sos" : (isMilestone ? "is-milestone" : "");
      const avatarUrl = getLivePhotoUrl(m.uid, m.photoURL);

      html += `
        <article class="msg-row ${isOwn ? "own" : "other"}" data-msg-id="${escapeHtml(m.id)}">
          <div class="msg-avatar" style="background:${escapeHtml(m.avatarColor || "#0B8F6C")}">${renderAvatarInner(m.nickname, avatarUrl)}</div>
          <div class="msg-col">
            <div class="msg-meta">
              <span class="msg-author">${escapeHtml(isOwn ? "Sen" : m.nickname)}</span>
              ${m.isAdmin ? `<span class="admin-badge">Admin</span>` : ""}
              ${m.isPremium ? `<span class="premium-badge">👑 Premium</span>` : ""}
              ${formatDaysBadge(m.smokeFreeDays)}
            </div>
            <div class="msg-bubble ${bubbleClass}">
              ${tagHtml}
              ${replyHtml}
              <p class="msg-text">${escapeHtml(m.text)}</p>
              <div class="msg-footer">
                <span class="msg-time">${formatTime(m.createdAt)}</span>
              </div>
            </div>
            <div class="msg-actions-row">
              <button type="button" class="msg-action-chip ${supported ? "supported" : ""}" data-action="support-msg" data-msg-id="${escapeHtml(m.id)}">
                ${supportLabel}
              </button>
              <button type="button" class="msg-action-chip" data-action="reply-msg" data-msg-id="${escapeHtml(m.id)}">
                Yanıtla
              </button>
              ${personalButtonsHtml}
              ${moderationButtonsHtml}
            </div>
          </div>
        </article>`;
    }

    feed.innerHTML = html;
    state.lastRenderedMsgId = newest ? newest.id : null;

    if (hasNewIncoming && state.activeTab !== "chat") {
      state.unreadCount += 1;
      updateUnreadBadge();
    }

    if (wasAtBottom || !prevLastId || (newest && newest.uid === state.user.uid)) {
      scrollChatToBottom(false);
    } else if (hasNewIncoming) {
      $("btn-scroll-bottom").classList.remove("hidden");
    }

    updateAdminStats();
  }

  function renderMembers() {
    const container = $("members-list");
    if (!container || !state.user) return;

    const isAdmin = Boolean(state.user.isAdmin);
    const query = state.memberSearch.trim().toLowerCase();

    const sorted = [...state.members].sort((a, b) => {
      const ao = isUserOnline(a) ? 1 : 0;
      const bo = isUserOnline(b) ? 1 : 0;
      if (ao !== bo) return bo - ao;
      if (Boolean(a.isAdmin) !== Boolean(b.isAdmin)) return a.isAdmin ? -1 : 1;
      return String(a.nickname || "").localeCompare(String(b.nickname || ""), "tr");
    });

    const onlineCount = sorted.filter(isUserOnline).length;
    $("online-count-label").textContent = String(Math.max(1, onlineCount));
    $("members-count-badge").textContent = String(sorted.length);

    const filtered = sorted.filter((m) => {
      if (state.memberFilter === "online" && !isUserOnline(m)) return false;
      if (state.memberFilter === "premium" && !m.isPremium) return false;
      if (query && !String(m.nickname || "").toLowerCase().includes(query)) return false;
      return true;
    });

    if (!filtered.length) {
      container.innerHTML = `<div class="empty-mini">Aramanızla eşleşen üye bulunamadı.</div>`;
      updateAdminStats();
      return;
    }

    container.innerHTML = filtered.map((m) => {
      const online = isUserOnline(m);
      const isSelf = m.uid === state.user.uid;
      const badge = getBadgeForDays(m.smokeFreeDays);
      const statusText = m.motto
        ? escapeHtml(m.motto)
        : (badge ? `${badge.title} • ${formatLastSeen(m)}` : formatLastSeen(m));

      const canModerate = isAdmin && !isSelf && !m.isAdmin;
      const blocked = isBlockedUid(m.uid);
      const dmBtnHtml = (!isSelf && !blocked)
        ? `<button type="button" class="member-dm-btn" data-action="start-dm" data-uid="${escapeHtml(m.uid)}" data-nickname="${escapeHtml(m.nickname)}" data-color="${escapeHtml(m.avatarColor || "#0B8F6C")}">
             ✉️ Mesaj
           </button>`
        : "";
      const blockBtnHtml = (!isSelf && !m.isAdmin)
        ? `<button type="button" class="member-block-btn ${blocked ? "is-blocked" : ""}" data-action="toggle-block" data-uid="${escapeHtml(m.uid)}" data-nickname="${escapeHtml(m.nickname)}">
             ${blocked ? "Engeli Kaldır" : "Engelle"}
           </button>`
        : "";
      const premBtnHtml = canModerate
        ? `<button type="button" class="member-premium-btn ${m.isPremium ? "is-active" : ""}" data-action="toggle-premium" data-uid="${escapeHtml(m.uid)}" data-is-premium="${m.isPremium ? "1" : "0"}" data-nickname="${escapeHtml(m.nickname)}">
             ${m.isPremium ? "Premium Al" : "👑 Premium"}
           </button>`
        : "";
      const banBtnHtml = canModerate
        ? `<button type="button" class="member-ban-btn" data-action="ban-member" data-uid="${escapeHtml(m.uid)}" data-device-id="${escapeHtml(m.deviceId || "")}" data-nickname="${escapeHtml(m.nickname)}">
             Banla
           </button>`
        : "";

      return `
        <div class="member-card">
          <div class="member-left">
            <div class="member-avatar-wrap">
              <div class="member-avatar" style="background:${escapeHtml(m.avatarColor || "#0B8F6C")}">${renderAvatarInner(m.nickname, m.photoURL)}</div>
              <span class="presence-dot ${online ? "online" : ""}" title="${online ? "Çevrimiçi" : "Çevrimdışı"}"></span>
            </div>
            <div class="member-info">
              <div class="member-name-row">
                <span class="member-name">${escapeHtml(m.nickname)}${isSelf ? " (Sen)" : ""}</span>
                ${m.isAdmin ? `<span class="admin-badge">Admin</span>` : ""}
                ${m.isPremium ? `<span class="premium-badge">👑 Premium</span>` : ""}
                ${formatDaysBadge(m.smokeFreeDays)}
              </div>
              <span class="member-sub">${blocked ? "🚫 Engellendi (mesajlarını görmüyorsun)" : statusText}</span>
            </div>
          </div>
          ${(dmBtnHtml || blockBtnHtml || canModerate) ? `<div class="member-actions">${dmBtnHtml}${blockBtnHtml}${premBtnHtml}${banBtnHtml}</div>` : ""}
        </div>`;
    }).join("");

    updateAdminStats();
    renderProfileBlockedList();
    renderMutedList();
  }

  function renderMutedList() {
    const listEl = $("admin-muted-list");
    const countEl = $("admin-muted-count-label");
    if (!listEl || !countEl) return;
    const now = Date.now();
    const mutedUsers = state.members.filter((m) => m.mutedUntil && m.mutedUntil > now);
    countEl.textContent = `${mutedUsers.length} kayıt`;
    if (!mutedUsers.length) {
      listEl.innerHTML = `<div class="empty-mini">Şu anda susturulmuş kullanıcı yok.</div>`;
      return;
    }
    listEl.innerHTML = mutedUsers.map((m) => {
      const remLabel = formatMuteRemaining(m.mutedUntil);
      return `
        <div class="banned-item">
          <div class="banned-item-info">
            <span class="banned-item-name">🔇 ${escapeHtml(m.nickname)}</span>
            <span class="banned-item-meta">${escapeHtml(m.muteReason || "Kural ihlali")} • Kalan: ${remLabel}</span>
          </div>
          <button type="button" class="btn-unban" data-action="admin-unmute" data-uid="${escapeHtml(m.uid)}" data-nickname="${escapeHtml(m.nickname)}">
            Susturmayı Kaldır
          </button>
        </div>`;
    }).join("");
  }

  function renderProfileBlockedList() {
    const listEl = $("profile-blocked-list");
    const countEl = $("profile-blocked-count");
    if (!listEl || !countEl || !state.user) return;
    const blocked = Array.isArray(state.user.blockedUids) ? state.user.blockedUids : [];
    countEl.textContent = `${blocked.length} kişi`;
    if (!blocked.length) {
      listEl.innerHTML = `<div class="empty-mini">Engellediğiniz kullanıcı bulunmuyor.</div>`;
      return;
    }
    listEl.innerHTML = blocked.map((uid) => {
      const m = state.members.find((u) => u.uid === uid);
      const name = (m && m.nickname) || uid.slice(0, 10);
      return `
        <div class="banned-item">
          <div class="banned-item-info">
            <span class="banned-item-name">${escapeHtml(name)}</span>
            <span class="muted-small">ID: ${escapeHtml(uid)}</span>
          </div>
          <button type="button" class="btn-unban" data-action="unblock-profile-user" data-uid="${escapeHtml(uid)}" data-nickname="${escapeHtml(name)}">
            Engeli Kaldır
          </button>
        </div>`;
    }).join("");
  }

  function renderBannedList() {
    const listEl = $("admin-banned-list");
    const count = state.bannedList.length;
    const totalAlerts = count + state.reportsList.length;

    const badge = $("admin-ban-badge");
    badge.textContent = String(totalAlerts);
    badge.classList.toggle("hidden", totalAlerts === 0);
    $("admin-banned-count-label").textContent = `${count} kayıt`;
    updateAdminStats();

    if (!count) {
      listEl.innerHTML = `<div class="empty-mini">Şu anda engellenmiş kullanıcı yok.</div>`;
      return;
    }

    listEl.innerHTML = state.bannedList.map((b, idx) => {
      const dateStr = new Date(b.bannedAt || Date.now()).toLocaleString("tr-TR", {
        day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit"
      });
      return `
        <div class="banned-item">
          <div class="banned-item-info">
            <span class="banned-item-name">${escapeHtml(b.nickname || "Üye")}</span>
            <span class="banned-item-meta">${escapeHtml(b.reason || "Kural ihlali")} • ${dateStr}</span>
            <span class="muted-small">ID: ${escapeHtml(b.uid || b.id)}</span>
          </div>
          <button type="button" class="btn-unban" data-action="unban-user" data-ban-idx="${idx}">
            Banı Kaldır
          </button>
        </div>`;
    }).join("");
  }

  function renderReportsList() {
    const listEl = $("admin-reports-list");
    const count = state.reportsList.length;
    $("admin-reports-count-label").textContent = `${count} bildirim`;
    renderBannedList(); // Üstteki toplam uyarı rozetini günceller

    if (!count) {
      listEl.innerHTML = `<div class="empty-mini">Bekleyen şikayet bildirimi yok.</div>`;
      return;
    }

    listEl.innerHTML = state.reportsList.map((r, idx) => `
      <div class="banned-item">
        <div class="banned-item-info">
          <span class="banned-item-name">${escapeHtml(r.targetNickname)} <span class="muted-small">(Bildiren: ${escapeHtml(r.reportedBy)})</span></span>
          <span class="banned-item-meta">"${escapeHtml(r.msgText)}"</span>
        </div>
        <div class="member-actions">
          <button type="button" class="admin-action-btn" data-action="report-delete-msg" data-report-idx="${idx}">Sil</button>
          <button type="button" class="admin-action-btn ban-solid" data-action="report-ban-user" data-report-idx="${idx}">Banla</button>
          <button type="button" class="btn-unban" data-action="report-dismiss" data-report-idx="${idx}">Kapat</button>
        </div>
      </div>`).join("");
  }

  function updateAdminStats() {
    $("admin-stat-users").textContent = String(state.members.length);
    $("admin-stat-premium").textContent = String(state.members.filter((m) => m.isPremium).length);
    $("admin-stat-msgs").textContent = String(state.messages.length + state.premiumMessages.length);
    $("admin-stat-bans").textContent = String(state.bannedList.length);
  }

  // ==========================================================================
  // KAYDIRMA VE YANITLAMA
  // ==========================================================================
  function isNearBottom(el) {
    return el.scrollHeight - el.scrollTop - el.clientHeight < 95;
  }

  function scrollChatToBottom(smooth) {
    const feed = $("chat-messages");
    if (!feed) return;
    feed.scrollTo({ top: feed.scrollHeight, behavior: smooth ? "smooth" : "auto" });
    $("btn-scroll-bottom").classList.add("hidden");
  }

  function setReply(msg) {
    state.replyTo = msg;
    $("reply-bar-author").textContent = msg.nickname;
    $("reply-bar-text").textContent = msg.text;
    $("reply-bar").classList.remove("hidden");
    $("chat-input").focus();
  }

  function clearReply() {
    state.replyTo = null;
    $("reply-bar").classList.add("hidden");
  }

  // ==========================================================================
  // ANLIK BAN KİLİT EKRANI
  // ==========================================================================
  function showBanLockout(banRecord, isDemoPreview = false) {
    $("auth-screen").classList.add("hidden");
    $("app-shell").classList.add("hidden");
    closeAnyOpenModal();

    const reasonEl = $("ban-lockout-reason");
    if (banRecord && banRecord.reason) {
      reasonEl.textContent = "Neden: " + banRecord.reason;
      reasonEl.classList.remove("hidden");
    } else {
      reasonEl.classList.add("hidden");
    }

    const refId = (banRecord && (banRecord.uid || banRecord.id)) || window.TemizNefesBackend.deviceId;
    $("ban-lockout-ref").textContent = "Referans: " + refId;

    const input = $("chat-input");
    if (input) {
      input.value = "";
      input.disabled = true;
    }

    $("ban-lockout").classList.remove("hidden");
    vibrate(140);
  }

  // ==========================================================================
  // 3 MODLU PROFESYONEL NEFES EGZERSİZİ STÜDYOSU
  // ==========================================================================
  function selectBreathMode(modeKey) {
    if (!BREATH_MODES[modeKey]) return;
    const wasRunning = state.breathRunning;
    stopBreathGuide();
    state.breathMode = modeKey;
    document.querySelectorAll("[data-breath-mode]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.breathMode === modeKey);
    });
    $("breath-count").textContent = BREATH_MODES[modeKey].label;
    if (wasRunning) startBreathGuide();
  }

  function stopBreathGuide() {
    state.breathRunning = false;
    if (state.breathTimer) {
      clearInterval(state.breathTimer);
      state.breathTimer = null;
    }
    const mode = BREATH_MODES[state.breathMode] || BREATH_MODES["478"];
    const circle = $("breath-circle");
    const halo = $("breath-halo");
    if (circle) {
      circle.className = "breath-circle";
      circle.style.transitionDuration = "0.6s";
    }
    if (halo) {
      halo.className = "breath-halo";
      halo.style.transitionDuration = "0.6s";
    }
    if ($("breath-phase")) $("breath-phase").textContent = "Hazır";
    if ($("breath-count")) $("breath-count").textContent = mode.label;
    if ($("breath-guidance")) {
      $("breath-guidance").textContent = "Başlamak için aşağıdaki butona dokun ve omuzlarını gevşet.";
    }
    if ($("btn-breath-toggle")) {
      $("btn-breath-toggle").textContent = "Nefes Egzersizini Başlat";
    }
  }

  function applyBreathPhaseVisual(phase) {
    const circle = $("breath-circle");
    const halo = $("breath-halo");
    const dur = Math.max(1, phase.sec - 0.15) + "s";
    circle.style.transitionDuration = dur;
    halo.style.transitionDuration = dur;
    circle.className = "breath-circle " + phase.cls;
    halo.className = "breath-halo " + phase.cls;
    $("breath-phase").textContent = phase.label;
    $("breath-guidance").textContent = phase.guide;
    vibrate(25);
  }

  function startBreathGuide() {
    const mode = BREATH_MODES[state.breathMode] || BREATH_MODES["478"];
    state.breathRunning = true;
    state.breathPhaseIdx = 0;
    state.breathSecLeft = mode.phases[0].sec;
    $("btn-breath-toggle").textContent = "Durdur";

    applyBreathPhaseVisual(mode.phases[0]);
    $("breath-count").textContent = String(state.breathSecLeft);

    state.breathTimer = setInterval(() => {
      if (!state.breathRunning) return;
      state.breathSecLeft -= 1;

      if (state.breathSecLeft <= 0) {
        state.breathPhaseIdx += 1;
        if (state.breathPhaseIdx >= mode.phases.length) {
          state.breathPhaseIdx = 0;
          state.breathCycles += 1;
          $("breath-cycle-pill").textContent = `${state.breathCycles} tur tamamlandı`;
          if (state.breathCycles === 3) {
            showToast("Harika! 3 tam nefes turu tamamladın, krizin gücü azalıyor 🌿", "success");
          }
        }
        const nextPhase = mode.phases[state.breathPhaseIdx];
        state.breathSecLeft = nextPhase.sec;
        applyBreathPhaseVisual(nextPhase);
      }
      $("breath-count").textContent = String(state.breathSecLeft);
    }, 1000);
  }

  function toggleBreathGuide() {
    if (state.breathRunning) {
      stopBreathGuide();
    } else {
      startBreathGuide();
    }
  }

  // ==========================================================================
  // MESAJ GÖNDERME
  // ==========================================================================
  async function handleSendMessage() {
    if (!canUserSendMessages()) {
      if (state.user && !state.user.rulesAccepted && !state.user.isAdmin) {
        openRulesModal();
        showToast("Mesaj yazabilmek için önce Topluluk Kurallarını onaylayın.", "warn");
      } else if (isUserMuted(state.user)) {
        showToast("Susturma süreniz bitene kadar mesaj gönderemezsiniz.", "warn");
      }
      return;
    }
    const input = $("chat-input");
    const raw = input.value;
    const check = window.TemizNefesModeration.validateMessage(raw);
    if (!check.ok) {
      showToast(check.error, "warn");
      vibrate(40);
      return;
    }

    const sendBtn = $("btn-send-msg");
    sendBtn.disabled = true;

    try {
      await window.TemizNefesBackend.sendMessage({
        text: check.value,
        type: "normal",
        replyTo: state.replyTo,
        room: state.activeRoom,
        channelId: state.activeChannel ? state.activeChannel.id : null
      });
      window.TemizNefesModeration.recordSentMessage(check.value);
      input.value = "";
      autoResizeTextarea(input);
      clearReply();
      updateComposerState();
      scrollChatToBottom(true);
    } catch (err) {
      showToast("Mesaj gönderilemedi: " + friendlyAuthError(err), "error");
    } finally {
      updateComposerState();
    }
  }

  function autoResizeTextarea(el) {
    if (!el.value) {
      el.style.height = "40px";
      return;
    }
    el.style.height = "40px";
    const nextH = Math.max(40, Math.min(el.scrollHeight, 112));
    el.style.height = nextH + "px";
  }

  function updateComposerState() {
    const input = $("chat-input");
    const len = input.value.trim().length;
    $("btn-send-msg").disabled = len === 0;
    const counter = $("char-counter");
    if (input.value.length > 350) {
      counter.textContent = `${input.value.length}/500`;
      counter.classList.remove("hidden");
    } else {
      counter.classList.add("hidden");
    }
  }

  function openBanConfirm({ uid, deviceId, nickname }) {
    state.banTarget = { uid, deviceId, nickname };
    $("ban-target-name").textContent = nickname || "Üye";
    $("ban-target-meta").textContent = `UID: ${uid}${deviceId ? " • Cihaz: " + deviceId.slice(0, 10) : ""}`;
    $("ban-reason-input").value = "Küfür veya hakaret";
    $("ban-purge-messages").checked = true;
    document.querySelectorAll(".reason-chip").forEach((c, idx) => c.classList.toggle("active", idx === 0));
    openModal("modal-ban-confirm");
  }

  // ==========================================================================
  // OLAY BAĞLANTILARI
  // ==========================================================================
  function bindEvents() {
    // İlk kullanıcı etkileşiminde Web Audio Context kilidini aç
    document.addEventListener("pointerdown", unlockAudioContext, { once: true, passive: true });
    document.addEventListener("keydown", unlockAudioContext, { once: true, passive: true });

    // Tema & Bildirim Sesi
    applyTheme(localStorage.getItem("tn_theme") || "light");
    renderSoundToggle();
    $("btn-theme-toggle").addEventListener("click", () => {
      const curr = document.documentElement.getAttribute("data-theme");
      applyTheme(curr === "dark" ? "light" : "dark");
    });
    $("btn-sound-toggle").addEventListener("click", () => {
      state.soundEnabled = !state.soundEnabled;
      localStorage.setItem("tn_sound_enabled", state.soundEnabled ? "1" : "0");
      renderSoundToggle();
      if (state.soundEnabled) {
        playIncomingMessageSound(true);
        showToast("🔔 Mesaj bildirim sesi açıldı.", "success");
      } else {
        showToast("🔕 Mesaj bildirim sesi kapatıldı.", "info");
      }
    });
    $("btn-push-enable").addEventListener("click", () => {
      setupPushNotifications(true);
    });

    // Giriş yöntemi geçişi (Misafir / E-posta)
    document.querySelectorAll("[data-auth-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.authMode = btn.dataset.authMode;
        document.querySelectorAll("[data-auth-mode]").forEach((b) => {
          b.classList.toggle("active", b === btn);
          b.setAttribute("aria-selected", String(b === btn));
        });
        $("form-quick-auth").classList.toggle("hidden", state.authMode !== "guest");
        $("form-email-auth").classList.toggle("hidden", state.authMode !== "email");
      });
    });

    // Rastgele takma ad üretici
    $("btn-random-nick").addEventListener("click", () => {
      $("quick-nickname").value = generateFriendlyNickname();
      $("quick-nickname").focus();
    });

    // Tek tıkla isim yazmadan misafir girişi
    $("btn-instant-guest").addEventListener("click", async () => {
      const btn = $("btn-instant-guest");
      btn.disabled = true;
      try {
        const guestName = generateFriendlyNickname("Misafir");
        await window.TemizNefesBackend.signInQuick({
          nickname: guestName,
          smokeFreeDays: $("quick-days").value
        });
        showToast(`${guestName} olarak hoş geldin! 🌿`, "success");
      } catch (err) {
        showToast(friendlyAuthError(err), "error");
      } finally {
        btn.disabled = false;
      }
    });

    // E-posta Giriş / Kayıt alt geçişi
    document.querySelectorAll("[data-email-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.emailAction = btn.dataset.emailAction;
        document.querySelectorAll("[data-email-action]").forEach((b) => b.classList.toggle("active", b === btn));
        const isReg = state.emailAction === "register";
        $("email-register-fields").classList.toggle("hidden", !isReg);
        $("email-nickname").required = isReg;
        $("btn-email-submit").querySelector("span").textContent = isReg ? "Kayıt Ol ve Katıl" : "Giriş Yap";
      });
    });

    // Misafir / Takma ad ile giriş
    $("form-quick-auth").addEventListener("submit", async (e) => {
      e.preventDefault();
      const nickCheck = window.TemizNefesModeration.validateNickname($("quick-nickname").value);
      if (!nickCheck.ok) {
        showToast(nickCheck.error, "warn");
        return;
      }
      const btn = $("btn-quick-submit");
      btn.disabled = true;
      try {
        await window.TemizNefesBackend.signInQuick({
          nickname: nickCheck.value,
          smokeFreeDays: $("quick-days").value
        });
      } catch (err) {
        showToast(friendlyAuthError(err), "error");
      } finally {
        btn.disabled = false;
      }
    });

    // E-posta Giriş / Kayıt
    $("form-email-auth").addEventListener("submit", async (e) => {
      e.preventDefault();
      let nickname = "";
      if (state.emailAction === "register") {
        const nickCheck = window.TemizNefesModeration.validateNickname($("email-nickname").value);
        if (!nickCheck.ok) {
          showToast(nickCheck.error, "warn");
          return;
        }
        nickname = nickCheck.value;
      }
      const btn = $("btn-email-submit");
      btn.disabled = true;
      try {
        await window.TemizNefesBackend.signInEmail({
          action: state.emailAction,
          email: $("auth-email").value.trim(),
          password: $("auth-password").value,
          nickname,
          smokeFreeDays: $("email-days").value
        });
      } catch (err) {
        showToast(friendlyAuthError(err), "error");
      } finally {
        btn.disabled = false;
      }
    });

    // Rozetlerim & Günlük Temiz Nefes Sözü
    $("btn-open-badges").addEventListener("click", () => {
      renderBadgesModal();
      openModal("modal-badges");
    });

    $("btn-daily-pledge").addEventListener("click", () => {
      const dates = getPledgeDates();
      const today = getTodayKey();
      if (!dates.includes(today)) {
        dates.push(today);
        localStorage.setItem("tn_pledge_dates", JSON.stringify(dates));
        vibrate(30);
        renderPledgeCard();
        showToast("💚 Harika! Bugünü sigarasız geçirme sözünü verdin!", "success");
      }
    });

    $("btn-quick-set-days").addEventListener("click", () => {
      closeModal("modal-badges");
      $("btn-profile").click();
      setTimeout(() => $("edit-days").focus(), 120);
    });

    $("btn-share-badge").addEventListener("click", async () => {
      if (!state.user) return;
      if (!canUserSendMessages()) {
        closeModal("modal-badges");
        if (!state.user.rulesAccepted && !state.user.isAdmin) openRulesModal();
        showToast("Paylaşım için önce Topluluk Kurallarını onaylamalısınız.", "warn");
        return;
      }
      const days = state.user.smokeFreeDays;
      const badge = getBadgeForDays(days);
      if (!badge) {
        showToast("Paylaşmak için önce sigarasız gün sayını gir.", "warn");
        closeModal("modal-badges");
        $("btn-profile").click();
        return;
      }
      const text = days === 0
        ? `${badge.icon} "${badge.title}" rozetimi aldım! Bugün sigarasız yeni bir hayata başlıyorum.`
        : `${badge.icon} ${days} gündür sigarasızım ve "${badge.title}" rozetine ulaştım! Birlikte başarıyoruz.`;
      const check = window.TemizNefesModeration.validateMessage(text);
      if (!check.ok) {
        showToast(check.error, "warn");
        return;
      }
      try {
        const targetRoom = (state.activeRoom === "premium" && hasPremiumAccess()) ? "premium" : "general";
        await window.TemizNefesBackend.sendMessage({ text: check.value, type: "milestone", room: targetRoom });
        window.TemizNefesModeration.recordSentMessage(check.value);
        closeModal("modal-badges");
        switchTab("chat");
        scrollChatToBottom(true);
        showToast("Başarın toplulukla paylaşıldı 🎉", "success");
      } catch (err) {
        showToast("Paylaşılamadı.", "error");
      }
    });

    // Kriz Anı / Nefes Egzersizi Modalı açma (hem üst şerit hem sohbet çubuğu)
    const openCravingModal = () => {
      $("sos-custom-note").value = "";
      state.breathCycles = 0;
      $("breath-cycle-pill").textContent = "0 tur tamamlandı";
      stopBreathGuide();
      openModal("modal-sos");
    };
    $("btn-open-craving").addEventListener("click", openCravingModal);
    $("btn-open-sos").addEventListener("click", openCravingModal);

    document.querySelectorAll("[data-breath-mode]").forEach((btn) => {
      btn.addEventListener("click", () => selectBreathMode(btn.dataset.breathMode));
    });
    $("btn-breath-toggle").addEventListener("click", toggleBreathGuide);

    $("btn-send-sos").addEventListener("click", async () => {
      if (!canUserSendMessages()) {
        closeModal("modal-sos");
        if (state.user && !state.user.rulesAccepted && !state.user.isAdmin) openRulesModal();
        showToast("Sohbete yazabilmek için önce Topluluk Kurallarını onaylamalısınız.", "warn");
        return;
      }
      const custom = $("sos-custom-note").value.trim();
      const text = custom || "Şu an sigara içme isteği yaşıyorum, biraz desteğe ihtiyacım var.";
      const check = window.TemizNefesModeration.validateMessage(text);
      if (!check.ok) {
        showToast(check.error, "warn");
        return;
      }
      try {
        const targetRoom = (state.activeRoom === "premium" && hasPremiumAccess()) ? "premium" : "general";
        await window.TemizNefesBackend.sendMessage({ text: check.value, type: "sos", room: targetRoom });
        window.TemizNefesModeration.recordSentMessage(check.value);
        closeModal("modal-sos");
        switchTab("chat");
        scrollChatToBottom(true);
        showToast("Destek çağrın topluluğa iletildi 💚", "success");
      } catch (err) {
        showToast("Gönderilemedi: " + friendlyAuthError(err), "error");
      }
    });

    // Ana 2 sekme geçişi
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    // Topluluk Kuralları Kalkan İkonu & Onay Akışı
    $("btn-open-rules").addEventListener("click", openRulesModal);
    $("btn-composer-open-rules").addEventListener("click", openRulesModal);
    $("rules-agree-checkbox").addEventListener("change", (e) => {
      $("btn-accept-rules").disabled = !e.target.checked;
    });
    $("btn-accept-rules").addEventListener("click", async () => {
      const btn = $("btn-accept-rules");
      btn.disabled = true;
      try {
        state.user = await window.TemizNefesBackend.acceptRules();
        closeModal("modal-rules");
        renderHeaderUser();
        showToast("🛡️ Topluluk kuralları onaylandı. Artık mesaj yazabilirsiniz!", "success");
      } catch (err) {
        showToast("Onay kaydedilemedi: " + friendlyAuthError(err), "error");
        btn.disabled = false;
      }
    });

    // Sohbet oda geçişi (Genel / Premium / Özel & DM)
    document.querySelectorAll("[data-room]").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchRoom(btn.dataset.room);
        syncComposerLockState();
      });
    });
    $("btn-back-general-room").addEventListener("click", () => switchRoom("general"));
    $("btn-exit-private-chat").addEventListener("click", () => switchRoom("private_hub"));
    $("btn-new-dm-from-hub").addEventListener("click", () => {
      switchTab("members");
      showToast("Özel mesaj göndermek istediğin üyenin yanındaki ✉️ Mesaj butonuna dokun.", "info");
    });

    $("btn-copy-room-code").addEventListener("click", async () => {
      const code = state.activeChannel && state.activeChannel.code;
      if (!code) return;
      try {
        await navigator.clipboard.writeText(code);
        showToast("Oda davet kodu kopyalandı: " + code, "success");
      } catch (_) {
        showToast("Oda kodu: " + code, "info");
      }
    });

    // Özel Oda Oluşturma & Kodla Katılma
    $("btn-open-create-room").addEventListener("click", () => {
      if (!hasPremiumAccess()) {
        showToast("Özel oda açmak için Premium üyelik gerekir 👑", "warn");
        switchRoom("premium");
        return;
      }
      $("new-room-name").value = "";
      $("new-room-desc").value = "";
      $("new-room-code").value = "NFS-" + Math.floor(100 + Math.random() * 900);
      $("new-room-open-premium").checked = false;
      openModal("modal-create-room");
    });

    $("form-create-room").addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = $("new-room-name").value.trim();
      if (name.length < 2 || window.TemizNefesModeration.containsProfanity(name)) {
        showToast("Lütfen uygun bir oda adı girin.", "warn");
        return;
      }
      try {
        const created = await window.TemizNefesBackend.createPrivateRoom({
          name,
          desc: $("new-room-desc").value.trim(),
          code: $("new-room-code").value.trim(),
          isOpenPremium: $("new-room-open-premium").checked
        });
        closeModal("modal-create-room");
        showToast(`🚪 "${created.name}" açıldı! Davet kodu: ${created.code}`, "success");
        openPrivateRoomChannel(created, false);
      } catch (err) {
        showToast(err.message || "Özel oda açılamadı.", "error");
      }
    });

    $("btn-open-join-room").addEventListener("click", () => {
      $("join-room-code-input").value = "";
      openModal("modal-join-room");
    });

    $("form-join-room").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const joined = await window.TemizNefesBackend.joinPrivateRoomByCode($("join-room-code-input").value);
        closeModal("modal-join-room");
        showToast(`🚪 "${joined.name}" odasına katıldın!`, "success");
        openPrivateRoomChannel(joined, false);
      } catch (err) {
        showToast(err.message || "Odaya katılınamadı.", "error");
      }
    });

    // Özel Hub kart tıklamaları (DM veya Özel Oda aç)
    $("dm-list").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action='open-dm']");
      if (!btn) return;
      const dm = state.directChats[parseInt(btn.dataset.dmIdx, 10)];
      if (dm) openDirectChatChannel(dm, false);
    });

    $("private-rooms-list").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action='open-private-room']");
      if (!btn) return;
      const r = state.privateRooms[parseInt(btn.dataset.roomIdx, 10)];
      if (r) openPrivateRoomChannel(r, false);
    });

    // Motivasyon bandı sonraki söz
    $("btn-announcement-next").addEventListener("click", () => {
      state.quoteIdx = (state.quoteIdx + 1) % MOTIVATION_QUOTES.length;
      renderAnnouncement();
    });

    // Sohbet yazma alanı
    const chatInput = $("chat-input");
    chatInput.addEventListener("input", () => {
      autoResizeTextarea(chatInput);
      updateComposerState();
    });
    chatInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey && window.innerWidth > 640) {
        e.preventDefault();
        if (!$("btn-send-msg").disabled) handleSendMessage();
      }
    });
    $("btn-send-msg").addEventListener("click", handleSendMessage);
    $("btn-cancel-reply").addEventListener("click", clearReply);

    // Sohbet kaydırma takipçisi
    const feed = $("chat-messages");
    feed.addEventListener("scroll", () => {
      const near = isNearBottom(feed);
      state.isAtBottom = near;
      if (near) $("btn-scroll-bottom").classList.add("hidden");
    });
    $("btn-scroll-bottom").addEventListener("click", () => scrollChatToBottom(true));

    // Sohbet mesaj aksiyonları
    feed.addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const action = btn.dataset.action;

      if (action === "support-msg") {
        vibrate(15);
        try {
          await window.TemizNefesBackend.toggleSupport(
            btn.dataset.msgId,
            state.activeRoom,
            state.activeChannel ? state.activeChannel.id : null
          );
          if (!state.hasGivenSupport) {
            state.hasGivenSupport = true;
            localStorage.setItem("tn_gave_support", "1");
            showToast("🤝 'Topluluk Destekçisi' rozetini kazandın!", "success");
          }
        } catch (_) {
          showToast("Destek gönderilemedi.", "error");
        }
      } else if (action === "reply-msg") {
        const msg = getActiveMessagesList().find((m) => m.id === btn.dataset.msgId);
        if (msg) setReply(msg);
      } else if (action === "report-msg") {
        const msg = getActiveMessagesList().find((m) => m.id === btn.dataset.msgId);
        if (!msg) return;
        try {
          await window.TemizNefesBackend.reportMessage(msg, state.activeRoom);
          showToast("Mesaj yönetici incelemesine bildirildi.", "info");
        } catch (_) {
          showToast("Bildirim gönderilemedi.", "error");
        }
      } else if (action === "block-user-msg") {
        const targetUid = btn.dataset.uid;
        const targetName = btn.dataset.nickname || "Üye";
        try {
          state.user = await window.TemizNefesBackend.blockUser(targetUid);
          renderMessages();
          renderMembers();
          showToast(`${targetName} engellendi. Mesajlarını artık görmeyeceksin.`, "info");
        } catch (err) {
          showToast(err.message || "Engellenemedi.", "error");
        }
      } else if (action === "violation-delete-mute") {
        const targetUid = btn.dataset.uid;
        const targetName = btn.dataset.nickname || "Üye";
        try {
          await window.TemizNefesBackend.deleteAndMuteUser({
            msgId: btn.dataset.msgId,
            room: state.activeRoom,
            channelId: state.activeChannel ? state.activeChannel.id : null,
            targetUid,
            durationMinutes: 1440,
            reason: "Kural İhlali (24 Saat Susturma)"
          });
          showToast(`Mesaj silindi ve ${targetName} 24 saat susturuldu 🔇`, "success");
        } catch (err) {
          showToast(err.message || "İşlem başarısız.", "error");
        }
      } else if (action === "delete-msg") {
        try {
          await window.TemizNefesBackend.deleteMessage(
            btn.dataset.msgId,
            state.activeRoom,
            state.activeChannel ? state.activeChannel.id : null
          );
          showToast("Mesaj silindi.", "success");
        } catch (err) {
          showToast(err.message || "Mesaj silinemedi.", "error");
        }
      } else if (action === "ban-from-msg") {
        openBanConfirm({
          uid: btn.dataset.uid,
          deviceId: btn.dataset.deviceId,
          nickname: btn.dataset.nickname
        });
      }
    });

    // Üyeler arama ve filtre
    $("member-search").addEventListener("input", (e) => {
      state.memberSearch = e.target.value;
      renderMembers();
    });
    document.querySelectorAll("[data-member-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.memberFilter = btn.dataset.memberFilter;
        document.querySelectorAll("[data-member-filter]").forEach((b) => b.classList.toggle("active", b === btn));
        renderMembers();
      });
    });

    // Üyeler listesi aksiyonları (Özel Mesaj DM + Admin Banla / Premium Ver)
    $("members-list").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      if (btn.dataset.action === "start-dm") {
        try {
          const dm = await window.TemizNefesBackend.openOrCreateDirectChat({
            uid: btn.dataset.uid,
            nickname: btn.dataset.nickname,
            avatarColor: btn.dataset.color
          });
          openDirectChatChannel(dm, false);
        } catch (err) {
          showToast(err.message || "Özel mesaj başlatılamadı.", "warn");
          if (!hasPremiumAccess()) {
            switchTab("chat");
            switchRoom("premium");
          }
        }
      } else if (btn.dataset.action === "toggle-block") {
        const uid = btn.dataset.uid;
        const name = btn.dataset.nickname || "Üye";
        const currentlyBlocked = isBlockedUid(uid);
        try {
          state.user = currentlyBlocked
            ? await window.TemizNefesBackend.unblockUser(uid)
            : await window.TemizNefesBackend.blockUser(uid);
          renderMessages();
          renderMembers();
          showToast(
            currentlyBlocked ? `${name} üzerindeki engel kaldırıldı.` : `${name} engellendi.`,
            "info"
          );
        } catch (err) {
          showToast(err.message || "İşlem başarısız.", "error");
        }
      } else if (btn.dataset.action === "ban-member") {
        openBanConfirm({
          uid: btn.dataset.uid,
          deviceId: btn.dataset.deviceId,
          nickname: btn.dataset.nickname
        });
      } else if (btn.dataset.action === "toggle-premium") {
        const currentlyPrem = btn.dataset.isPremium === "1";
        try {
          await window.TemizNefesBackend.setMemberPremium(btn.dataset.uid, !currentlyPrem);
          showToast(
            !currentlyPrem
              ? `👑 ${btn.dataset.nickname} artık Premium üye!`
              : `${btn.dataset.nickname} için Premium yetkisi kaldırıldı.`,
            "success"
          );
        } catch (err) {
          showToast(err.message || "Premium güncellenemedi.", "error");
        }
      }
    });

    // Profil Modalı & Fotoğraf Yükleme
    $("btn-profile").addEventListener("click", () => {
      if (!state.user) return;
      $("edit-nickname").value = state.user.nickname || "";
      $("edit-days").value = typeof state.user.smokeFreeDays === "number" ? String(state.user.smokeFreeDays) : "";
      $("edit-motto").value = state.user.motto || "";
      $("profile-uid-val").textContent = state.user.uid || "—";
      $("profile-mode-val").textContent = "Canlı Firebase (temiz-nefes-a82b8)";
      $("profile-photo-status").textContent = "Fotoğraf seçmek veya çekmek için avatara dokun (150×150 JPEG, maks. 30 KB).";
      renderHeaderUser();
      renderProfileAvatarPreview();
      renderProfileBlockedList();
      openModal("modal-profile");
    });

    const triggerAvatarFilePicker = () => {
      const inp = $("profile-photo-input");
      if (!inp) return;
      inp.value = "";
      inp.click();
    };
    $("btn-avatar-upload").addEventListener("click", triggerAvatarFilePicker);
    $("btn-trigger-photo").addEventListener("click", triggerAvatarFilePicker);

    $("profile-photo-input").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;

      const statusEl = $("profile-photo-status");
      const btnTrigger = $("btn-trigger-photo");
      const btnAvatar = $("btn-avatar-upload");
      btnTrigger.disabled = true;
      btnAvatar.disabled = true;
      statusEl.textContent = "Görsel 150×150 JPEG (maks. 30 KB) olarak sıkıştırılıyor...";

      try {
        const dataUrl = await compressImageToAvatarDataUrl(file, 150, 30 * 1024);
        const kb = (dataUrl.length / 1024).toFixed(1);
        statusEl.textContent = `Firestore'a kaydediliyor (${kb} KB)...`;

        const savedUrl = await window.TemizNefesBackend.saveProfilePhotoBase64(dataUrl);

        state.user.photoURL = savedUrl;
        renderProfileAvatarPreview();
        renderHeaderUser();
        renderMessages();
        renderMembers();
        statusEl.textContent = `Profil fotoğrafın kaydedildi ✓ (${kb} KB)`;
        showToast("📷 Profil fotoğrafın kaydedildi!", "success");
      } catch (err) {
        const msg = (err && err.code === "permission-denied")
          ? "Kayıt izni reddedildi. Güncel firestore.rules dosyasını Firebase Console'da Publish edin."
          : (err && err.message) || "Fotoğraf kaydedilemedi.";
        statusEl.textContent = msg;
        showToast(msg, "error");
      } finally {
        btnTrigger.disabled = false;
        btnAvatar.disabled = false;
      }
    });

    $("btn-remove-photo").addEventListener("click", async () => {
      const btn = $("btn-remove-photo");
      btn.disabled = true;
      try {
        state.user = await window.TemizNefesBackend.removeProfilePhoto();
        renderProfileAvatarPreview();
        renderHeaderUser();
        renderMessages();
        renderMembers();
        $("profile-photo-status").textContent = "Fotoğraf kaldırıldı; baş harf avatarına dönüldü.";
        showToast("Profil fotoğrafı kaldırıldı.", "info");
      } catch (err) {
        showToast("Fotoğraf kaldırılamadı.", "error");
      } finally {
        btn.disabled = false;
      }
    });

    $("profile-blocked-list").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-action='unblock-profile-user']");
      if (!btn) return;
      try {
        state.user = await window.TemizNefesBackend.unblockUser(btn.dataset.uid);
        renderMessages();
        renderMembers();
        showToast(`${btn.dataset.nickname} üzerindeki engel kaldırıldı.`, "success");
      } catch (_) {
        showToast("Engel kaldırılamadı.", "error");
      }
    });

    $("form-profile-edit").addEventListener("submit", async (e) => {
      e.preventDefault();
      const nickCheck = window.TemizNefesModeration.validateNickname($("edit-nickname").value);
      if (!nickCheck.ok) {
        showToast(nickCheck.error, "warn");
        return;
      }
      const motto = $("edit-motto").value.trim();
      if (motto && window.TemizNefesModeration.containsProfanity(motto)) {
        showToast("Motivasyon sözünde uygunsuz ifade bulunmamalıdır.", "warn");
        return;
      }
      try {
        state.user = await window.TemizNefesBackend.updateProfile({
          nickname: nickCheck.value,
          smokeFreeDays: $("edit-days").value,
          motto
        });
        renderHeaderUser();
        renderProfileAvatarPreview();
        closeModal("modal-profile");
        showToast("Profilin Firestore üzerinde güncellendi.", "success");
      } catch (err) {
        showToast("Profil güncellenemedi: " + friendlyAuthError(err), "error");
      }
    });

    $("btn-copy-uid").addEventListener("click", async () => {
      const uid = state.user && state.user.uid;
      if (!uid) return;
      try {
        await navigator.clipboard.writeText(uid);
        showToast("UID kopyalandı: " + uid, "success");
      } catch (_) {
        showToast("UID: " + uid, "info");
      }
    });

    $("btn-profile-open-rules").addEventListener("click", () => {
      closeModal("modal-profile");
      openRulesModal();
    });

    $("btn-logout").addEventListener("click", async () => {
      closeModal("modal-profile");
      await window.TemizNefesBackend.signOut();
      showToast("Çıkış yapıldı.", "info");
    });

    // KVKK & Google Play: Hesabımı ve Verilerimi Kalıcı Olarak Sil
    $("btn-delete-account").addEventListener("click", () => {
      closeModal("modal-profile");
      openModal("modal-delete-account");
    });

    $("btn-confirm-delete-account").addEventListener("click", async () => {
      const btn = $("btn-confirm-delete-account");
      btn.disabled = true;
      btn.textContent = "Siliniyor...";
      try {
        const res = await window.TemizNefesBackend.deleteAccountAndData();
        closeModal("modal-delete-account");
        if (res && res.authRequiresRelogin) {
          showToast("Profil ve mesaj verileriniz silindi. Oturum kapatıldı.", "success");
        } else {
          showToast("Hesabınız ve tüm verileriniz kalıcı olarak silindi.", "success");
        }
      } catch (err) {
        showToast("Hesap silinemedi: " + friendlyAuthError(err), "error");
      } finally {
        btn.disabled = false;
        btn.textContent = "Evet, Kalıcı Olarak Sil";
      }
    });

    // Admin Ban Onay Modalı
    document.querySelectorAll(".reason-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        document.querySelectorAll(".reason-chip").forEach((c) => c.classList.toggle("active", c === chip));
        $("ban-reason-input").value = chip.dataset.reason;
      });
    });

    $("btn-confirm-ban").addEventListener("click", async () => {
      if (!state.banTarget) return;
      const btn = $("btn-confirm-ban");
      btn.disabled = true;
      try {
        await window.TemizNefesBackend.banUser({
          uid: state.banTarget.uid,
          deviceId: state.banTarget.deviceId,
          nickname: state.banTarget.nickname,
          reason: $("ban-reason-input").value.trim() || "Topluluk kuralları ihlali",
          purgeMessages: $("ban-purge-messages").checked
        });
        const name = state.banTarget.nickname;
        state.banTarget = null;
        closeModal("modal-ban-confirm");
        showToast(`${name} engellendi ve erişimi kilitlendi.`, "success");
      } catch (err) {
        showToast(err.message || "Banlama işlemi başarısız.", "error");
      } finally {
        btn.disabled = false;
      }
    });

    // Admin Yönetim & Denetim Paneli Modalı
    $("btn-admin-panel").addEventListener("click", () => {
      $("admin-announcement-input").value = state.pinnedAnnouncement || "";
      renderReportsList();
      renderMutedList();
      renderBannedList();
      renderAdminOversight();
      openModal("modal-admin");
    });

    $("admin-muted-list").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-action='admin-unmute']");
      if (!btn) return;
      try {
        await window.TemizNefesBackend.unmuteUser(btn.dataset.uid);
        showToast(`${btn.dataset.nickname} için susturma kaldırıldı.`, "success");
      } catch (_) {
        showToast("Susturma kaldırılamadı.", "error");
      }
    });

    document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.adminTab;
        document.querySelectorAll("[data-admin-tab]").forEach((b) => b.classList.toggle("active", b === btn));
        $("admin-pane-general").classList.toggle("hidden", target !== "general");
        $("admin-pane-oversight").classList.toggle("hidden", target !== "oversight");
        if (target === "oversight") renderAdminOversight();
      });
    });

    // Admin Özel Oda & DM Denetim Aksiyonları
    $("admin-all-rooms-list").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const room = state.adminAllRooms[parseInt(btn.dataset.idx, 10)];
      if (!room) return;
      if (btn.dataset.action === "admin-inspect-room") {
        closeModal("modal-admin");
        openPrivateRoomChannel(room, true);
      } else if (btn.dataset.action === "admin-delete-room") {
        try {
          await window.TemizNefesBackend.deletePrivateRoom(room.id);
          showToast(`"${room.name}" odası silindi.`, "success");
        } catch (_) {
          showToast("Oda silinemedi.", "error");
        }
      }
    });

    $("admin-all-dms-list").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action='admin-inspect-dm']");
      if (!btn) return;
      const dm = state.adminAllDms[parseInt(btn.dataset.idx, 10)];
      if (!dm) return;
      closeModal("modal-admin");
      openDirectChatChannel(dm, true);
    });

    $("btn-save-announcement").addEventListener("click", async () => {
      const text = $("admin-announcement-input").value.trim();
      try {
        await window.TemizNefesBackend.setAnnouncement(text);
        showToast(text ? "Duyuru yayınlandı." : "Duyuru temizlendi.", "success");
      } catch (_) {
        showToast("Duyuru kaydedilemedi.", "error");
      }
    });

    $("btn-clear-announcement").addEventListener("click", async () => {
      $("admin-announcement-input").value = "";
      try {
        await window.TemizNefesBackend.setAnnouncement("");
        showToast("Otomatik motivasyon bandına dönüldü.", "info");
      } catch (_) {}
    });

    // Bildirilen mesaj aksiyonları
    $("admin-reports-list").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const idx = parseInt(btn.dataset.reportIdx, 10);
      const rep = state.reportsList[idx];
      if (!rep) return;

      if (btn.dataset.action === "report-dismiss") {
        await window.TemizNefesBackend.dismissReport(rep.id);
        showToast("Bildirim kapatıldı.", "info");
      } else if (btn.dataset.action === "report-delete-msg") {
        try {
          if (rep.msgId) await window.TemizNefesBackend.deleteMessage(rep.msgId, rep.room || "general");
          await window.TemizNefesBackend.dismissReport(rep.id);
          showToast("Bildirilen mesaj silindi.", "success");
        } catch (_) {
          showToast("Mesaj silinemedi.", "error");
        }
      } else if (btn.dataset.action === "report-ban-user") {
        await window.TemizNefesBackend.dismissReport(rep.id);
        closeModal("modal-admin");
        openBanConfirm({
          uid: rep.targetUid,
          deviceId: rep.targetDeviceId,
          nickname: rep.targetNickname
        });
      }
    });

    $("admin-banned-list").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-action='unban-user']");
      if (!btn) return;
      const idx = parseInt(btn.dataset.banIdx, 10);
      const record = state.bannedList[idx];
      if (!record) return;
      try {
        await window.TemizNefesBackend.unbanUser(record);
        showToast(`${record.nickname} için ban kaldırıldı.`, "success");
      } catch (_) {
        showToast("Ban kaldırılamadı.", "error");
      }
    });

    // Modal Kapatma
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closeModal(backdrop.id);
      });
    });
  }

  // ==========================================================================
  // UYGULAMAYI BAŞLAT
  // ==========================================================================
  function boot() {
    bindEvents();
    renderAnnouncement();
    setInterval(() => {
      if (state.user && state.user.mutedUntil) {
        syncComposerLockState();
        renderMutedList();
      }
    }, 15000);

    window.TemizNefesBackend.init({
      onConfigError(message) {
        const modePill = $("auth-mode-pill");
        if (modePill) {
          modePill.textContent = "Firebase Bağlantı Hatası";
          modePill.className = "mode-pill mode-demo";
        }
        const errBanner = $("auth-error-banner");
        if (errBanner) {
          errBanner.textContent = message;
          errBanner.classList.remove("hidden");
        }
        $("btn-quick-submit").disabled = true;
        $("btn-instant-guest").disabled = true;
        $("btn-email-submit").disabled = true;
      },

      onRoomError(room, err) {
        const msg = (err && err.code === "permission-denied")
          ? (room === "premium"
            ? "Premium Oda erişimi Firestore güvenlik kuralları tarafından reddedildi (isPremium: true gerekir)."
            : "Sohbet okuma yetkisi reddedildi. Firestore Rules kurallarının yayınlandığından emin olun.")
          : "Firestore bağlantısında hata oluştu.";
        showToast(msg, "error");
      },

      onAuthReady(user) {
        const modePill = $("auth-mode-pill");
        if (modePill) {
          modePill.textContent = "Canlı Firebase Bağlı";
          modePill.className = "mode-pill mode-live";
        }
        const errBanner = $("auth-error-banner");
        if (errBanner) errBanner.classList.add("hidden");

        state.user = user;
        if (!user) {
          state.generalLoaded = false;
          state.premiumLoaded = false;
          state.channelLoaded = false;
          state.lastGeneralMsgId = null;
          state.lastPremiumMsgId = null;
          state.lastChannelMsgId = null;
          $("app-shell").classList.add("hidden");
          $("auth-screen").classList.remove("hidden");
          return;
        }

        $("auth-screen").classList.add("hidden");
        $("ban-lockout").classList.add("hidden");
        $("chat-input").disabled = false;
        $("app-shell").classList.remove("hidden");
        renderHeaderUser();
        switchRoom(state.activeRoom);
        syncComposerLockState();
        renderMembers();
        renderReportsList();
        renderBannedList();

        // İlk girişte (kurallar henüz onaylanmadıysa) Kurallar penceresini otomatik aç
        if (!user.rulesAccepted && !user.isAdmin) {
          openRulesModal();
        }

        // Kullanıcı giriş yaptığında bildirim izni iste ve FCM token'ı Firestore'a kaydet
        setupPushNotifications(false);
      },

      onForegroundPush(payload) {
        const notif = (payload && payload.notification) || {};
        const data = (payload && payload.data) || {};
        if (data.senderUid && state.user && data.senderUid === state.user.uid) return;
        playIncomingMessageSound();
        if (notif.title || notif.body) {
          showToast(`${notif.title ? notif.title + ": " : ""}${notif.body || ""}`, "info");
        }
      },

      onUserUpdated(updatedUser) {
        const prevPrem = state.user && state.user.isPremium;
        const prevMuted = isUserMuted(state.user);
        state.user = updatedUser;
        renderHeaderUser();
        syncComposerLockState();
        renderMessages();
        renderMembers();
        if (!prevPrem && updatedUser && updatedUser.isPremium) {
          showToast("👑 Hesabına Premium üyelik tanımlandı!", "success");
        }
        if (!prevMuted && isUserMuted(updatedUser)) {
          showToast("🔇 Topluluk kuralları ihlali nedeniyle geçici olarak susturuldunuz.", "error");
        }
      },

      onMessages(messages) {
        const list = messages || [];
        const newest = list[list.length - 1];
        const isNewIncoming = state.generalLoaded && newest && newest.id !== state.lastGeneralMsgId && shouldNotifyMessage(newest);
        state.generalLoaded = true;
        state.lastGeneralMsgId = newest ? newest.id : null;
        state.messages = list;

        if (isNewIncoming) {
          notifyIncomingMessage(newest, "Genel Sohbet");
        }
        if (state.activeRoom === "general") {
          renderMessages();
        } else {
          if (isNewIncoming && state.activeTab !== "chat") {
            state.unreadCount += 1;
            updateUnreadBadge();
          }
          updateAdminStats();
        }
      },

      onPremiumMessages(messages) {
        const list = messages || [];
        const newest = list[list.length - 1];
        const hasNew = state.premiumLoaded && newest && newest.id !== state.lastPremiumMsgId && shouldNotifyMessage(newest);
        state.premiumLoaded = true;
        state.premiumMessages = list;
        state.lastPremiumMsgId = newest ? newest.id : null;

        if (hasNew && hasPremiumAccess()) {
          notifyIncomingMessage(newest, "Premium Oda");
        }
        if (state.activeRoom === "premium" && hasPremiumAccess()) {
          renderMessages();
        } else {
          if (hasNew && hasPremiumAccess()) {
            state.premiumUnreadCount += 1;
            updateUnreadBadge();
          }
          updateAdminStats();
        }
      },

      onPrivateRooms(rooms) {
        state.privateRooms = rooms || [];
        renderPrivateHub();
      },

      onDirectChats(dms) {
        state.directChats = dms || [];
        renderPrivateHub();
      },

      onAdminAllPrivateRooms(rooms) {
        state.adminAllRooms = rooms || [];
        renderAdminOversight();
      },

      onAdminAllDirectChats(dms) {
        state.adminAllDms = dms || [];
        renderAdminOversight();
      },

      onMembers(members) {
        state.members = members || [];
        renderMembers();
        renderMessages();
      },

      onBannedList(bannedList) {
        state.bannedList = bannedList || [];
        renderBannedList();
      },

      onReports(reportsList) {
        state.reportsList = reportsList || [];
        renderReportsList();
      },

      onAnnouncement(text) {
        state.pinnedAnnouncement = text || "";
        renderAnnouncement();
      },

      onBannedLockout(banRecord) {
        showBanLockout(banRecord, false);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
