# Temiz Nefes — Push Bildirim Sunucusu (Render.com)

Bu klasör, Cloud Firestore'da yeni mesaj oluştuğunda (`messages`, `premium_messages`, `direct_chats`) kullanıcıların `users/{uid}.fcmToken` kayıtlarına **Firebase Cloud Messaging (FCM)** push bildirimi gönderen hafif Node.js sunucusudur.

## Render.com Kurulum Adımları

1. **Firebase Service Account Anahtarı Alın:**
   - [Firebase Console](https://console.firebase.google.com/project/temiz-nefes-a82b8/settings/serviceaccounts/adminsdk) > **Service accounts** > **Generate new private key** butonuna basıp JSON dosyasını indirin.
2. **Render Web Service Oluşturun:**
   - [Render Dashboard](https://dashboard.render.com) > **New +** > **Web Service**.
   - GitHub reponuzu (`yasarpub/temiz-nefes`) bağlayın.
   - **Root Directory:** `push-server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
3. **Ortam Değişkenini (Environment Variable) Ekleyin:**
   - **Key:** `FIREBASE_SERVICE_ACCOUNT_JSON`
   - **Value:** İndirdiğiniz Service Account JSON dosyasının tam içeriği.
4. **Deploy:**
   - Sunucu ayağa kalktığında `/health` adresi `ok` döner ve yeni gelen mesajlar için otomatik FCM push bildirimleri başlar.

> **Güvenlik Notu:** Service Account JSON dosyasını ve `.env` dosyalarını kesinlikle Git'e eklemeyin (`.gitignore` içinde engellenmiştir).
