/**
 * ============================================================================
 * MODERASYON, KURALLAR FİLTRESİ VE HIZ SINIRI (RATE-LIMIT)
 * ============================================================================
 * Kapsam:
 * 1) Reklam, link (http, www, .com, .tr vb.) ve kişisel bilgi (telefon/e-posta)
 * 2) Siyasi tartışma, ırk/din/etnik köken ayrımcılığı ve nefret söylemi
 * 3) +18, müstehcen içerik ve küfür/hakaret
 * 4) Spam ve hız sınırı (rate-limit)
 */
(function () {
  "use strict";

  // 1) +18, Müstehcen İçerik ve Küfür / Hakaret
  const EXACT_PROFANITY_NSFW = [
    "amk", "aq", "amq", "mk", "oc", "sg", "siktir", "sikerim", "sikeyim",
    "sikik", "sikis", "orospu", "oruspu", "pic", "yarrak", "yarak",
    "got", "gotveren", "ibne", "kahpe", "pezevenk", "gavat", "pust",
    "mal", "salak", "aptal", "gerizekali", "dangalak", "serefsiz",
    "haysiyetsiz", "namussuz", "itoglu", "kaltak", "surtuk", "fahise",
    "amcik", "amcuk", "tasak", "tassak", "dalyarak", "lavuk", "yavsak",
    "porno", "porn", "seks", "sex", "escort", "eskort", "nude", "ciplak",
    "masturbasyon", "erotik", "seksapalite", "jigolo", "onlyfans", "nsfw",
    "fuck", "fucking", "shit", "bitch", "asshole", "bastard", "cunt", "milf", "xxx"
  ];

  const SUBSTRING_PROFANITY_NSFW = [
    "siktir", "sikeyim", "sikerim", "orospu", "oruspu", "pezevenk",
    "gotveren", "amcik", "amcuk", "yarrak", "dalyarak", "gerizekali",
    "serefsiz", "yavsak", "motherfuck", "porno", "onlyfans", "eskort", "masturbasyon"
  ];

  // 2) Siyasi Tartışma, Irk/Din/Etnik Köken Ayrımcılığı ve Nefret Söylemi
  const EXACT_POLITICAL_HATE = [
    "akp", "chp", "mhp", "hdp", "demparti", "iyiparti", "zaferpartisi",
    "tip", "bbp", "yrp", "refahpartisi", "erdogan", "imamoglu", "kilicdaroglu",
    "bahceli", "ozdag", "secim", "oyver", "iktidar", "muhalefet", "siyaset",
    "siyasi", "propaganda", "komunist", "fasist", "nazi", "terorist",
    "irkci", "irkcilik", "kafir", "dinsiz", "yobaz", "gerici", "gavur",
    "ermeni", "yahudi", "siyonist", "suriyeli", "multeci"
  ];

  const SUBSTRING_POLITICAL_HATE = [
    "siyaset", "propaganda", "irkcilik", "nefretsoylemi", "terorist",
    "oyverin", "oyvermeyin", "secimprop", "fasist", "kafirler", "yobazlar"
  ];

  // 3) Reklam, Linkler (http, https, www, .com, .net, .org, instagram, telegram, whatsapp vb.) ve Kişisel Bilgi
  const LINK_AND_AD_REGEX = /(https?:\/\/|www\.|[a-z0-9-]+\.(com|net|org|tr|co|io|xyz|site|online|app|info|biz|me|gg|ly|tv|ru|de|uk)(\/|\b)|t\.me\/|wa\.me\/|discord\.gg\/|\b(instagram|insta|telegram|whatsapp|wp|tiktok|youtube|youtu\.be|facebook|snapchat|twitter|discord)\b|reklam\s*icin|dm\s*den\s*satis|kupon\s*kodu)/i;
  const PERSONAL_INFO_REGEX = /(\+?90\s?5\d{2}[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}|\b0?5\d{2}[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}\b|\b0?\d{3}[\s.-]?\d{3}[\s.-]?\d{4}\b|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|\b\d{11}\b)/i;

  function normalizeText(str) {
    return String(str || "")
      .toLowerCase()
      .replace(/ç/g, "c")
      .replace(/ğ/g, "g")
      .replace(/ı/g, "i")
      .replace(/İ/g, "i")
      .replace(/ö/g, "o")
      .replace(/ş/g, "s")
      .replace(/ü/g, "u")
      .replace(/[@4]/g, "a")
      .replace(/[3]/g, "e")
      .replace(/[1!|]/g, "i")
      .replace(/[0]/g, "o")
      .replace(/[$5]/g, "s")
      .replace(/[7]/g, "t")
      .replace(/(.)\1{2,}/g, "$1")
      .trim();
  }

  function matchWordLists(rawText, exactList, rootList) {
    const normalized = normalizeText(rawText);
    if (!normalized) return false;

    const tokens = normalized.split(/[^a-z0-9+]+/).filter(Boolean);
    for (const token of tokens) {
      if (exactList.includes(token)) return true;
      for (const root of rootList) {
        if (token.includes(root)) return true;
      }
    }

    const compact = normalized.replace(/[^a-z]/g, "");
    for (const root of rootList) {
      if (compact.includes(root)) return true;
    }
    return false;
  }

  function containsProfanityOrNsfw(rawText) {
    if (/\+18\b/i.test(String(rawText || ""))) return true;
    return matchWordLists(rawText, EXACT_PROFANITY_NSFW, SUBSTRING_PROFANITY_NSFW);
  }

  function containsPoliticalOrHate(rawText) {
    return matchWordLists(rawText, EXACT_POLITICAL_HATE, SUBSTRING_POLITICAL_HATE);
  }

  function containsLinkOrAd(rawText) {
    return LINK_AND_AD_REGEX.test(String(rawText || ""));
  }

  function containsPersonalInfo(rawText) {
    return PERSONAL_INFO_REGEX.test(String(rawText || ""));
  }

  function containsProfanity(rawText) {
    return containsProfanityOrNsfw(rawText) || containsPoliticalOrHate(rawText);
  }

  function validateNickname(rawName) {
    const name = String(rawName || "").trim().replace(/\s+/g, " ");
    if (name.length < 2) {
      return { ok: false, error: "Takma ad en az 2 karakter olmalıdır." };
    }
    if (name.length > 24) {
      return { ok: false, error: "Takma ad en fazla 24 karakter olabilir." };
    }
    if (containsProfanityOrNsfw(name)) {
      return { ok: false, error: "+18, müstehcen ifade veya küfür içeren takma ad kullanılamaz." };
    }
    if (containsPoliticalOrHate(name)) {
      return { ok: false, error: "Siyasi veya ayrımcı ifade içeren takma ad kullanılamaz." };
    }
    if (containsLinkOrAd(name) || containsPersonalInfo(name)) {
      return { ok: false, error: "Takma ad link, reklam veya kişisel bilgi içeremez." };
    }
    return { ok: true, value: name };
  }

  // Hız sınırı (rate-limit) ve tekrar spam takipçisi
  const recentTimestamps = [];
  let lastMessageText = "";
  let repeatCount = 0;

  function validateMessage(rawText) {
    const cfg = (window.TEMIZ_NEFES_CONFIG && window.TEMIZ_NEFES_CONFIG.chat) || {};
    const maxLen = cfg.maxMessageLength || 500;
    const minIntervalMs = cfg.minIntervalMs || 2500;
    const burstWindowMs = cfg.burstWindowMs || 20000;
    const burstMax = cfg.burstMaxMessages || 5;

    const text = String(rawText || "").trim();
    if (!text) {
      return { ok: false, error: "Boş mesaj gönderilemez." };
    }
    if (text.length > maxLen) {
      return { ok: false, error: `Mesaj en fazla ${maxLen} karakter olabilir.` };
    }

    // 1) Reklam, link ve kişisel bilgi kontrolü
    if (containsLinkOrAd(text)) {
      return {
        ok: false,
        category: "ad_link",
        error: "Mesajınız topluluk kurallarına aykırı ifadeler içeriyor (Reklam, link veya sosyal medya paylaşımı yasaktır)."
      };
    }
    if (containsPersonalInfo(text)) {
      return {
        ok: false,
        category: "pii",
        error: "Mesajınız topluluk kurallarına aykırı ifadeler içeriyor (Telefon numarası veya kişisel bilgi paylaşımı yasaktır)."
      };
    }

    // 2) +18, müstehcen içerik ve küfür kontrolü
    if (containsProfanityOrNsfw(text)) {
      return {
        ok: false,
        category: "nsfw_profanity",
        error: "Mesajınız topluluk kurallarına aykırı ifadeler içeriyor (+18, müstehcen içerik ve küfür yasaktır)."
      };
    }

    // 3) Siyasi tartışma, ırk/din/etnik köken ayrımcılığı ve nefret söylemi kontrolü
    if (containsPoliticalOrHate(text)) {
      return {
        ok: false,
        category: "politics_hate",
        error: "Mesajınız topluluk kurallarına aykırı ifadeler içeriyor (Siyasi tartışma, ayrımcılık veya nefret söylemi yasaktır)."
      };
    }

    // 4) Aynı mesajı art arda spamlama kontrolü
    const normalized = text.toLowerCase();
    if (normalized === lastMessageText && repeatCount >= 2) {
      return {
        ok: false,
        error: "Aynı mesajı art arda tekrar gönderemezsiniz."
      };
    }

    // 5) Hız sınırı (Rate-Limit) kontrolü
    const now = Date.now();
    if (recentTimestamps.length > 0) {
      const diff = now - recentTimestamps[recentTimestamps.length - 1];
      if (diff < minIntervalMs) {
        const waitSec = Math.ceil((minIntervalMs - diff) / 1000);
        return {
          ok: false,
          error: `Çok hızlı mesaj gönderiyorsun. Lütfen ${waitSec} saniye bekle.`
        };
      }
    }

    while (recentTimestamps.length > 0 && now - recentTimestamps[0] > burstWindowMs) {
      recentTimestamps.shift();
    }
    if (recentTimestamps.length >= burstMax) {
      const oldestWait = Math.ceil((burstWindowMs - (now - recentTimestamps[0])) / 1000);
      return {
        ok: false,
        error: `Spam koruması aktif. Yeni mesaj için ${Math.max(1, oldestWait)} saniye bekle.`
      };
    }

    return { ok: true, value: text };
  }

  function recordSentMessage(text) {
    recentTimestamps.push(Date.now());
    const normalized = String(text || "").trim().toLowerCase();
    if (normalized === lastMessageText) {
      repeatCount += 1;
    } else {
      lastMessageText = normalized;
      repeatCount = 1;
    }
  }

  window.TemizNefesModeration = {
    containsProfanity,
    containsProfanityOrNsfw,
    containsPoliticalOrHate,
    containsLinkOrAd,
    containsPersonalInfo,
    validateNickname,
    validateMessage,
    recordSentMessage
  };
})();
