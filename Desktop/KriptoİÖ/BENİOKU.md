GRUP-8
GRUP-7
GRUP-4
GRUP-1

# KriptoFlow - Lightweight Crypto Editor

Bu proje, **Grain-128 AEAD** ve **Xoodyak** (AEAD & Hash) algoritmalarını görsel bir akış şeması (React Flow) üzerinden simüle eden ve gerçek C implementasyonlarını kullanan bir web uygulamasıdır.

## 🚀 Yeni Eklenen Özellikler (Xoodyak Entegrasyonu)

Son yapılan güncellemeler ile sisteme Xoodyak algoritmasının tüm yetenekleri eklenmiştir:

### 1. Xoodyak AEAD (Şifreleme & Deşifreleme)
- **Modlar:** Hem Şifreleme (Encrypt) hem de Deşifreleme (Decrypt) desteği.
- **Dinamik Arayüz:** Mod değiştirildiğinde giriş handle'ları (Ciphertext/Tag) otomatik olarak güncellenir.
- **Doğrulama:** Deşifreleme sırasında Authentication Tag doğrulaması yapılır. Hatalı tag durumunda sistem uyarı verir.
- **NIST Uyumluluğu:** Çıktılar NIST standartlarına uygun şekilde (Ciphertext + Tag) birleşik olarak da görüntülenebilir.

### 2. Xoodyak Hash
- **Kapasite:** 256-bit (32-byte) güvenli özetleme.
- **Arayüz:** Sadece mesaj girişi ve hash çıktısı içeren sade bir node yapısı.
- **Görüntüleme:** Sonuçlar hem HEX hem de Base64 formatında incelenebilir.

### 3. Akıllı Çıktı Panelleri
- **AEAD Output:** Bağlandığı node'un moduna göre (Şifreleme/Deşifreleme) otomatik olarak şekil alan dinamik bir çıktı paneli.
- **Hash Output:** Sadece hash sonuçlarına odaklanan özel çıktı paneli.

## 🛠️ Teknik Detaylar

- **Backend:** Python Flask (Port 5000)
- **Kripto Motoru:** Xoodyak C Reference Implementation (DLL üzerinden çağrılır)
- **Frontend:** React + TypeScript + Vite
- **Görselleştirme:** React Flow

## 📖 Kullanım Kılavuzu

1. Sol panelden istediğiniz algoritmayı sürükleyip bırakın.
2. Girişleri (Key, Nonce, Text) bağlayın.
3. Deşifreleme yapacaksanız Xoodyak kutusunu **DECRYPT** moduna alın.
4. Üstteki **▶ Run** butonuna basarak işlemi başlatın.
