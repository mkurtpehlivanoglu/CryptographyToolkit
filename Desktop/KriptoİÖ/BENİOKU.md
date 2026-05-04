GRUP-3       
GRUP-5
GRUP-2
GRUP-8

# KriptoFlow - Lightweight Crypto Editor

Bu proje **Grain-128 AEAD**, **Xoodyak** (AEAD & Hash), **ASCON**, **GIFT-COFB** ve **ISAP** algoritmalarını görsel bir akış şeması (React Flow) üzerinden simüle eden ve gerçek C implementasyonlarını kullanan bir web uygulamasıdır.

## 🚀 Yeni Eklenen Özellikler (ASCON, GIFT-COFB, ISAP Entegrasyonu)

###  ASCON (Şifreleme & Deşifreleme)
- **Modlar:** Encrypt ve Decrypt işlemlerini destekler (ASCON-128 / ASCON-128a varyantları).
- **Dinamik Arayüz:** Plaintext, Associated Data (AD) ve Nonce değişimlerine göre iç durum otomatik güncellenir.
- **Doğrulama:** Deşifreleme sırasında Tag doğrulaması yapılır; uyuşmazlık durumunda çıktı reddedilir.
- **NIST Standardı:** NIST Lightweight Cryptography yarışması kazanan algoritmalardan biridir ve Ciphertext + Tag formatı kullanır.

### GIFT-COFB AEAD (Şifreleme & Deşifreleme)
- **Modlar:** Encrypt ve Decrypt işlemleri desteklenir.
- **Performans:** GIFT block cipher tabanlı yüksek verimli yapı.
- **Dinamik Yapı:** COFB modu üzerinden blok işleme yapılır.
- **Doğrulama:** Authentication Tag doğrulaması yapılır.
- **Standart Uyumluluk:** Ciphertext + Tag üretir

###  ISAP (Şifreleme & Deşifreleme)
- **Modlar:** Hem Şifreleme (Encrypt) hem Deşifreleme (Decrypt) desteği sağlar.
- **Yan Kanal Güvenliği:** Cache ve güç analizi (side-channel) saldırılarına karşı dayanıklı olacak şekilde tasarlanmıştır.
- **Dinamik Arayüz:** Anahtar (Key) veya Nonce değiştiğinde iç durum (state) otomatik olarak yeniden başlatılır.
- **Doğrulama:**  Deşifreleme sırasında Authentication Tag kontrolü yapılır; hatalı tag durumunda işlem reddedilir.
- **NIST Uyumluluğu:** Çıktılar AEAD standardına uygun şekilde Ciphertext + Tag formatında üretilir.


### Xoodyak Entegrasyonu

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

### 3. Grain-128AEAD (Şifreleme & Deşifreleme)
- **Modlar:** Şifreleme (Encrypt) ve Deşifreleme (Decrypt) desteği sağlar.
- **Algoritma Yapısı:** Akış şifreleme (stream cipher) tabanlı hafif bir AEAD algoritmasıdır.
- **İç Durum (State):** 128-bit anahtar ve nonce kullanılarak başlatılan iç durum (LFSR + NFSR yapısı) üzerinden çalışır.
- **Dinamik Yapı:** Her byte üretiminde iç durum güncellenir, böylece güçlü rastgelelik ve güvenlik sağlanır.
- **Şifreleme Mekanizması:** Plaintext, üretilen keystream ile XOR işlemine tabi tutulur ve ciphertext elde edilir.
- **Doğrulama:** Deşifreleme sırasında Authentication Tag kontrol edilir; uyuşmazlık durumunda çıktı reddedilir.
- **Standart Uyumluluk:** AEAD yapısına uygun şekilde Ciphertext + Tag üretir.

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
3. İnput kısmında plain text girildiğinde hex kutucuğunun seçilmesi gerekir.
4. Deşifreleme yapacaksanız Xoodyak kutusunu **DECRYPT** moduna alın.
5. Üstteki **▶ Run** butonuna basarak işlemi başlatın.

## Test verileri
ASCON: 
Count = 1
Key = 000102030405060708090A0B0C0D0E0F10111213
Nonce = 000102030405060708090A0B0C0D0E0F
PT = 
AD = 
CT = ABB688EFA0B9D56B33277A2C97D2146B

ISAP
Count = 2
Key = 000102030405060708090A0B0C0D0E0F
Nonce = 000102030405060708090A0B0C0D0E0F
PT = 
AD = 00
CT = 40FEAD6FDF1C2D6D6EAE40DEDDFF9F55

GIFT:
Count = 1
Key = 000102030405060708090A0B0C0D0E0F
Nonce = 000102030405060708090A0B0C0D0E0F
PT = 
AD = 
CT = 368965836D36614DE2FC24D0F801B9AF

XOODYAK:
Count = 1
Key = 000102030405060708090A0B0C0D0E0F
Nonce = 000102030405060708090A0B0C0D0E0F
PT = 
AD = 
CT = 4968DC9C714B06A98D1905C6447B4939

GRAİN:
Count = 1
Key = 000102030405060708090A0B0C0D0E0F
Nonce = 000102030405060708090A0B
PT = 
AD = 
CT = D51FD5D16177B434

Daha fazla test verisi için: https://csrc.nist.gov/Projects/lightweight-cryptography/finalists

