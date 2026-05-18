# KriptoFlow — Lightweight Crypto Toolkit

KriptoFlow, **NIST Lightweight Cryptography** finalist algoritmalarını görsel bir düğüm tabanlı akış editörü (React Flow) üzerinde çalıştırabilen bir web uygulamasıdır. Her algoritmanın C referans implementasyonu, `.dll` dosyaları aracılığıyla Python/Flask arka planı üzerinden çağrılır.

---

## 🔐 Desteklenen Algoritmalar

### 1. Grain-128AEAD v2
| Özellik | Değer |
|---|---|
| Tür | Stream Cipher + AEAD |
| Anahtar | 128-bit (16 byte) |
| Nonce / IV | 96-bit (12 byte) |
| Tag | 64-bit (8 byte) |
| **Modlar** | ✅ Şifreleme · ✅ Deşifreleme |

**Özellikler:**
- Gerçek `grain.dll` üzerinden C implementasyonu çalıştırılır.
- NIST Core Input yapısı (Encode(|AD|) ‖ AD ‖ Plaintext ‖ 0x80) görselleştirilir.
- LFSR ve NFSR register durumu düğüm üzerinde gösterilir.
- NIST format çıktısı (Ciphertext ‖ Tag) üretilir.

---

### 2. Xoodyak AEAD
| Özellik | Değer |
|---|---|
| Tür | Sponge-based AEAD (Xoodoo permütasyonu) |
| Anahtar | 128-bit (16 byte) |
| Nonce / IV | 128-bit (16 byte) |
| Tag | 128-bit (16 byte) |
| **Modlar** | ✅ Şifreleme · ✅ Deşifreleme |

**Özellikler:**
- Gerçek `xoodyak_aead.dll` kullanılır.
- Deşifreleme sırasında Authentication Tag doğrulaması yapılır.
- Hatalı tag durumunda sistem hata mesajı döndürür.

---

### 3. Xoodyak Hash
| Özellik | Değer |
|---|---|
| Tür | Sponge Hash |
| Çıktı | 256-bit (32 byte) |
| Anahtar | Gerekmez |
| **Modlar** | ✅ Hash |

**Özellikler:**
- Gerçek `xoodyak_hash.dll` kullanılır.
- Çıktılar HEX ve Base64 formatında gösterilir.

---

### 4. Elephant AEAD (160 / 176 / 200)
| Özellik | Değer |
|---|---|
| Tür | Sponge-based AEAD |
| Anahtar | 128-bit (16 byte) |
| Nonce | 96-bit (12 byte) |
| Tag | 64-bit (Elephant 160/176) · 128-bit (Elephant 200) |
| **Modlar** | ✅ Şifreleme · ✅ Deşifreleme |

**Özellikler:**
- 3 varyant: `elephant160.dll`, `elephant176.dll`, `elephant200.dll`.
- Düğüm üzerindeki menüden varyant seçilebilir.
- Tüm çıktılar büyük harf (uppercase) hex formatında gösterilir.

---

### 5. Photon-Beetle AEAD (Rate=128 / Rate=32)
| Özellik | Değer |
|---|---|
| Tür | Sponge-based AEAD (PHOTON permütasyonu) |
| Anahtar | 128-bit (16 byte) |
| Nonce | 128-bit (16 byte) |
| Tag | 128-bit (16 byte) |
| **Modlar** | ✅ Şifreleme · ✅ Deşifreleme |

**Özellikler:**
- 2 varyant: `photonbeetle128.dll` (Rate=128) ve `photonbeetle32.dll` (Rate=32).
- Rate=128 daha hızlı; Rate=32 daha az kaynak kullanır (donanım için).
- Tüm çıktılar büyük harf (uppercase) hex formatında gösterilir.

---

### 6. Photon-Beetle Hash
| Özellik | Değer |
|---|---|
| Tür | Sponge Hash (PHOTON permütasyonu) |
| Çıktı | 256-bit (32 byte) |
| Anahtar | Gerekmez |
| **Modlar** | ✅ Hash |

**Özellikler:**
- Gerçek `photonbeetlehash.dll` kullanılır.
- Çıktılar büyük harf hex formatında gösterilir.

---

### 7. S-Box Analyzer
| Özellik | Değer |
|---|---|
| Tür | S-Box Kriptoanaliz Motoru |
| Giriş | S-Box Dizisi (Predefined veya Custom) |
| Çıktı | 42 Farklı Kriptografik Özellik ve Matrisler |

**Özellikler:**
- **42 Farklı Kriptografik Özellik**: DDT, LAT, BCT, ACT tabloları, non-linearity, differential uniformity, APN ve Bent testleri.
- **Dinamik Gruplandırma**: Dropdown menüsünde S-Box'lar bit boyutlarına göre (3-Bit ile 9-Bit arasında) otomatik olarak gruplandırılır.
- **İnteraktif Matris Görünümü**: DDT, LAT, BCT ve ACT matrisleri `🔍 View` butonu ile anında genişletilip incelenebilir.
- **SageMath Uyumlu**: Tüm hesaplamalar SageMath API'si ile birebir uyumludur.

#### 🧪 S-Box Test Senaryoları (Test Cases)

##### 1. PRESENT S-Box (4-Bit)
- **Seçilecek S-Box:** `PRESENT` (4-Bit S-Boxes)
- **Beklenen Sonuçlar:** `is_permutation: Yes`, `differential_uniformity: 4`, `nonlinearity: 4`, `linearity: 4`, `linear_branch_number: 2`, `differential_branch_number: 3`.
- **Örnek Tablo Satırları (Row 1):**
  - **DDT Row 1:** `[0, 0, 0, 4, 0, 0, 0, 4, 0, 4, 0, 0, 0, 4, 0, 0]`
  - **LAT Row 1:** `[0, 0, 0, 0, 0, -4, 0, -4, 0, 0, 0, 0, 0, -4, 0, 4]`
  - **ACT Row 1:** `[16, -16, 0, 0, 0, 0, 0, 0, 0, 0, -16, 16, 0, 0, 0, 0]`

##### 2. AES S-Box (8-Bit)
- **Seçilecek S-Box:** `AES` (8-Bit S-Boxes)
- **Beklenen Sonuçlar:** `is_permutation: Yes`, `differential_uniformity: 4`, `nonlinearity: 112`, `linearity: 16`.
- **Örnek Tablo Satırları (Row 1):**
  - **DDT Row 1:** `[0, 2, 0, 0, 2, 0, 2, 0, 2, 2, 2, 2, 2, 2, 2, 2, ...]`
  - **LAT Row 1:** `[0, 12, 0, 12, 14, 6, 2, -6, 12, 0, 8, 12, 2, 10, 2, -6, ...]`
  - **ACT Row 1:** `[256, -8, -8, -8, 24, 16, 0, -32, -32, -16, 0, 8, -8, -24, -8, 0, ...]`

##### 3. SageMath APN S-Box (3-Bit)
- **Seçilecek S-Box:** `Custom`
- **Giriş Değerleri:** `7, 6, 0, 4, 2, 5, 1, 3`
- **Beklenen Sonuçlar:** `is_permutation: Yes`, `differential_uniformity: 2`, `is_apn: Yes`, `nonlinearity: 2`.
- **Örnek Tablo Satırları (Row 1):**
  - **DDT Row 1:** `[0, 2, 2, 0, 2, 0, 0, 2]`
  - **LAT Row 1:** `[0, 0, 0, 0, 2, 2, 2, -2]`
  - **ACT Row 1:** `[8, 0, 0, 0, 0, 0, 0, -8]`

##### 4. Ascon S-Box (5-Bit)
- **Seçilecek S-Box:** `Ascon` (5-Bit S-Boxes)
- **Beklenen Sonuçlar:** `is_permutation: Yes`, `differential_uniformity: 8`, `nonlinearity: 12`, `linearity: 8`.
- **Örnek Tablo Satırları (Row 1):**
  - **DDT Row 1:** `[0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 0, 4, 0, 4, 0, 4, ...]`
  - **LAT Row 1:** `[0, 0, 0, 0, 0, 0, 8, 0, 0, 4, 4, 0, 0, -4, 4, 0, ...]`
  - **ACT Row 1:** `[32, 0, 0, 0, 0, 0, 0, 0, -32, 0, 0, 0, 0, 0, 0, 0, ...]`

##### 5. Optimal_S0 S-Box (4-Bit)
- **Seçilecek S-Box:** `Custom`
- **Giriş Değerleri:** `0, 1, 2, 13, 4, 7, 15, 6, 8, 11, 12, 9, 3, 14, 10, 5`
- **Beklenen Sonuçlar:** `is_permutation: Yes`, `differential_uniformity: 4`, `nonlinearity: 4`, `fixed_points: 0, 1, 2`.
- **Örnek Tablo Satırları (Row 1):**
  - **DDT Row 1:** `[0, 2, 0, 4, 0, 2, 0, 0, 0, 2, 0, 0, 0, 2, 0, 4]`
  - **LAT Row 1:** `[0, 4, 0, 4, 2, 2, -2, -2, 0, 0, 0, 0, 2, -2, -2, 2]`
  - **ACT Row 1:** `[16, -16, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 8, -8, -8, 8]`

---

## 🛠️ Teknik Altyapı

| Katman | Teknoloji |
|---|---|
| Frontend | React + TypeScript + Vite |
| Görselleştirme | React Flow (drag-and-drop canvas) |
| Backend | Python Flask (Port 5000) |
| Kripto Motoru | C Referans implementasyonları (.dll) |
| Stil | Vanilla CSS + Inline Styles |

---

## 🚀 Çalıştırma

### Backend (Python)
```powershell
cd backend
python api\server.py
```
Sunucu `http://127.0.0.1:5000` adresinde başlar.

### Frontend (React)
```powershell
cd frontend
npm install       # İlk kurulum için
npm run dev
```
Uygulama `http://localhost:5173` adresinde açılır.

---

## 📖 Kullanım Kılavuzu

1. **Düğüm Ekleme:** Sol panelden istediğiniz algoritmayı canvas üzerine sürükleyip bırakın.
2. **Bağlantı Kurma:** Her düğümün sol tarafındaki noktalara giriş (Key, Nonce, Plaintext, AD) bağlantıları çekin.
   - **Key / Nonce** için → `Key / IV` düğümü kullanın.
   - **Plaintext / Ciphertext / AD / Tag** için → `Text Input` düğümü kullanın.
3. **Mod Seçimi:** Deşifreleme yapacaksanız düğüm üzerindeki **DECRYPT** butonuna tıklayın. Giriş portları otomatik güncellenir.
4. **Algoritma Bilgisi:** Her düğümün sağ üst köşesindeki **`?`** butonuna tıklayarak; Key boyutu, Tag boyutu, padding gereksinimi ve bağlantı gereksinimlerine ulaşabilirsiniz.
5. **Çalıştırma:** Tüm bağlantılar tamamlandıktan sonra sağ üstteki **▶ Run** butonuna basın.

---

## 📁 Proje Yapısı

```
Kriptoquiz1-main/
├── backend/
│   └── api/
│       ├── server.py          # Flask API (tüm endpoint'ler)
│       ├── grain.dll
│       ├── xoodyak_aead.dll
│       ├── xoodyak_hash.dll
│       ├── elephant160.dll
│       ├── elephant176.dll
│       ├── elephant200.dll
│       ├── photonbeetle128.dll
│       ├── photonbeetle32.dll
│       └── photonbeetlehash.dll
├── frontend/
│   └── src/
│       ├── api/               # Backend API istemcileri
│       │   ├── grain128api.ts
│       │   ├── xoodyakapi.ts
│       │   ├── elephantapi.ts
│       │   └── photonbeetleapi.ts
│       ├── components/nodes/  # React Flow düğüm bileşenleri
│       │   ├── BaseNode.tsx       ← Ortak yardım paneli + AlgoSpec
│       │   ├── Grain128Node.tsx
│       │   ├── XoodyakNode.tsx
│       │   ├── XoodyakHashNode.tsx
│       │   ├── ElephantNode.tsx
│       │   ├── PhotonBeetleNode.tsx
│       │   └── PhotonBeetleHashNode.tsx
│       ├── hooks/
│       │   └── useFlowStore.ts    ← Pipeline yürütme mantığı
│       └── types/
│           └── nodes.ts           ← Tüm düğüm veri tipleri
└── compile_all.bat            # DLL derleme betiği
```

---

## ⚠️ Bilinen Kısıtlamalar

- **Padding:** Key ve Nonce değerleri doğru byte boyutunda girilmelidir. Otomatik padding yalnızca Grain-128 için Key/IV üzerinde uygulanır.
- **Deşifreleme:** AEAD deşifrelemesi için hem **Ciphertext** hem de şifrelemeden elde edilen **Tag** değeri zorunludur. Tag yanlış girilirse sistem `Authentication failed` hatası verir.
- **DLL Uyumluluğu:** `.dll` dosyaları Windows x64 için derlenmiştir. Linux/macOS desteği yoktur.
- **Geliştirme Sunucusu:** Flask `debug=True` modunda çalışmaktadır; üretim ortamı için bir WSGI sunucusu (Gunicorn vb.) kullanılmalıdır.

---

## 💎 Gelişmiş Entegrasyon: Stream Ciphers & Lightweight AEAD Süiti

KriptoFlow'un son güncellemesiyle, toplam **18 yeni gelişmiş algoritma** (11 Akış Şifreleyicisi, 6 Hafif Sıklet AEAD ve 1 Sünger Hash) platforma entegre edilmiştir. Bu algoritmaların tamamı dinamik katlama (minimize), kapatma (close), canlı sonuç önizleme (inline output preview) ve interaktif teknik şartname sayfaları (`?` info panel) içeren **Premium `<BaseNode>`** arayüzü ile desteklenmiştir.

### 🌟 Yeni Eklenen Algoritma Tanımları

#### A. Akış Şifreleyicileri (Stream Ciphers)
1. **RC4 (Rivest Cipher 4):** Durum tablosu permütasyonuna dayalı, basit ve hızlı klasik akış şifreleyicisi (40-2048 bit anahtar).
2. **ChaCha20:** Salsa20 tabanlı, ARX (Toplama-Döndürme-XOR) mimarisine dayanan, TLS 1.3 ve SSH standartlarında kabul görmüş son derece güvenli modern akış şifresi.
3. **Salsa20:** Daniel J. Bernstein tarafından eSTREAM yarışması için tasarlanan ve ChaCha20'ye öncülük eden yüksek hızlı şifreleyici.
4. **HC-128:** eSTREAM yazılım profilinin kazananlarından, iki adet 512 kelimelik durum tablosu kullanan ultra verimli akış şifresi.
5. **HC-256:** HC-128'in 256-bit güvenlik seviyesine yükseltilmiş varyantı.
6. **Rabbit:** 128-bit anahtar ve 513-bit dahili durum kullanan, eSTREAM yazılım profili kazananı yüksek performanslı şifreleyici.
7. **A5/1:** GSM mobil haberleşme standartlarında ses gizliliği sağlamak için geliştirilmiş, 3 adet LFSR kaymaçlı klasik akış şifresi.
8. **E0:** Bluetooth kablosuz standardının bağlantı gizlilik katmanında kullanılan LFSR tabanlı akış şifresi.
9. **Trivium:** 80-bit anahtar boyutuyla 3 adet LFSR kaymacının (288-bit) basit geri besleme yapısını kullanan donanım şampiyonu akış şifresi.
10. **Mickey 2.0:** Kısıtlı donanımlar için eSTREAM portföyünde yer alan, düzensiz saat darbesi (clocking) kontrollü kaymaç yapısı kullanan şifreleyici.
11. **Grain-Stream:** Donanım odaklı popüler Grain ailesinin, LFSR ve NFSR kaymaçları kullanan akış şifresi varyantı.

#### B. Hafif Sıklet AEAD (Lightweight AEAD)
12. **ASCON-80pq:** NIST LWC yarışmasının birincisi seçilen ASCON ailesinin, kuantum sonrası güvenliğe odaklanan 160-bit anahtarlı permütasyon tabanlı AEAD şeması.
13. **GIFT-COFB:** GIFT-128 blok şifresini COFB (Geri Beslemeli) modda kullanan donanım dostu NIST hafif sıklet adayı.
14. **ISAP:** Yan kanal saldırılarına (DPA) ve hata enjeksiyonlarına karşı donanımsal koruma gerektirmeyen, e-mobilite odaklı özel AEAD tasarımı.
15. **TinyJAMBU:** 128-bit durum permütasyonu ile çalışan ve donanımda en az alan kaplayan NIST LWC finalistlerinden biri.
16. **Romulus-N:** Skinny-128 tweakable blok şifreleyicisini kullanan, matematiksel güvenlik kanıtları en güçlü blok tabanlı AEAD finalisti.
17. **Schwaemm:** Sparkle permütasyon ailesini temel alan, ARX yapılı Beetle sünger AEAD şeması.

#### C. Sünger Hash (Sponge Hash)
18. **Esch Hash:** Sparkle permütasyonu üzerine kurulmuş, Esch-256 (32 byte) ve Esch-384 (48 byte) varyantları olan yüksek hızlı hafif sıklet sünger hash fonksiyonu.

---

### 🧪 Doğrulanmış Test Vektörleri (Test Vectors)

Aşağıdaki girdileri (Hex formatında) platformdaki düğümlere bağlayarak şifreleme ve deşifreleme işlemlerini anında test edebilir, beklenen çıktıların doğruluğunu gözlemleyebilirsiniz.

#### 1. Akış Şifreleyicileri Test Vektörleri (Girdi Plaintext: `48454C4C4F` - "HELLO")

| Algoritma | Key (Hex) | Nonce / IV (Hex) | Beklenen Ciphertext (Hex) |
|---|---|---|---|
| **A5/1** | `0011223344556677` | `112233` | `F9FA6A13FD` |
| **E0** | `00112233445566778899AABBCCDDEEFF` | `112233445566778899AA` | `C1459801CD` |
| **Trivium** | `00112233445566778899` | `112233445566778899AA` | `A8BEE0B435` |
| **Mickey 2.0** | `00112233445566778899` | `1122334455` | `16C7B12428` |
| **Grain-Stream** | `00112233445566778899` | `1122334455667788` | `60C5BA2806` |

*Not: RC4, ChaCha20, Salsa20, HC-128/256 ve Rabbit için de kendi anahtar uzunluklarına uygun (örneğin ChaCha20 için 32 byte anahtar ve 12 byte nonce) girdilerle aynı şekilde şifreleme/deşifreleme yapabilirsiniz.*

#### 2. Hafif Sıklet AEAD Test Vektörleri (Plaintext: `48454C4C4F`, Ek Veri (AD): `01020304`)

| Algoritma | Key (Hex) | Nonce / IV (Hex) | Beklenen Ciphertext (Hex) | Beklenen Tag (Hex) |
|---|---|---|---|---|
| **TinyJAMBU** | `00112233445566778899AABBCCDDEEFF` | `112233445566778899AABBCC` | `FEEF7F2511` | `EE26189E0BBFE5CF` |
| **Romulus-N** | `00112233445566778899AABBCCDDEEFF` | `112233445566778899AABBCCDDEEFF00` | `6F935F351C` | `060630B55F1D5610BA97AE194FF3C153` |
| **Schwaemm** | `00112233445566778899AABBCCDDEEFF` | `112233445566778899AABBCCDDEEFF00` | `7A08B23147` | `B9221CF3D0569EF455B1C63139ECB5B8` |

#### 3. Esch Hash Test Vektörleri (Girdi Mesajı: `48454C4C4F` - "HELLO")

* **Esch-256 Çıktı Hash (Hex):**
  `7032FBCDD7DA8CD3A69206FAC4D1B2BFD45B8705B9C6AFBBDB2D4CCA3EEEF359`
* **Esch-384 Çıktı Hash (Hex):**
  `DDF1525D18CFABAF2744805F40AD8B63EEF6899AAFA4FC163BB823F795BFF3F3F5C7CAB7F648642047A451489DFA5DFA`

---

## 🎨 Proje Arayüzü Walkthrough (Kullanıcı Akışı Raporu)

KriptoFlow'un görsel düğüm tabanlı premium arayüzünde tam bir akış oluşturmak ve test etmek için aşağıdaki adımları izleyin:

```mermaid
graph TD
    A[Key / IV Düğümü Ekle] -->|Anahtar & Nonce Hex Bağla| C[Kriptografik İşlem Düğümü: örn. ChaCha20]
    B[Text Input Düğümü Ekle] -->|Düz Metin/Hex Bağla| C
    C -->|Encrypt Modunda Çalıştır| D[Düğüm İçi Çıktı Alanı & Dış Bağlantılar]
    D -->|Ciphertext Çıktı Portu| E[Text Output Düğümü]
    D -->|Tag Çıktı Portu (AEAD)| E
```

### Düğüm Arayüzü Kullanım Kılavuzu:
1. **Sol Panelden Seçim Yapın:**
   - Standart hash algoritmaları için yenilenen **`Standard Hash Functions`** kategorisinden (MD5, SHA vb.) seçim yapabilirsiniz.
   - Yeni akış şifreleri ve hafif sıklet AEAD'ler için **`Stream Ciphers`** ve **`Lightweight AEAD`** bölümlerini kullanın.
2. **Minimize / Genişletme:** 
   - Çok fazla düğüm eklediğinizde ekranı temiz tutmak için düğümlerin sağ üst köşesindeki daraltma (`-`) butonuna basarak gövdelerini gizleyebilirsiniz. İstediğiniz an genişletme (`v`) butonuyla geri açabilirsiniz.
3. **Teknik Detayları İnceleyin:**
   - Herhangi bir algoritmanın sınırlarını (örn: anahtar/nonce boyutları) hatırlamak için düğümün başlığındaki `?` (yardım) simgesine dokunun. O algoritmaya ait tam şema ve gereksinimler anında karşınıza gelecektir.
4. **Modları Belirleyin:**
   - AEAD düğümlerinin (örn: Romulus-N) üzerindeki dropdown menüsünden **Encrypt** (Şifreleme) veya **Decrypt** (Deşifreleme) modunu seçin. Giriş handle'ları (örneğin deşifreleme için zorunlu olan `Tag` portu) dinamik olarak güncellenecektir.
5. **▶ Run Butonuna Basın:**
   - Canvas'ın sağ üstünde yer alan yeşil **`▶ Run`** butonuna tıkladığınızda tüm pipeline Flask backend sunucumuz üzerinden C DLL'lerine gönderilir ve sonuçlar düğümlerin kendi üzerindeki HEX alanlarında anında gösterilir!

---

### 📸 Premium KriptoFlow Arayüz Görünümü

Geliştirdiğimiz yeni premium düğüm tasarımlarını, daraltılmış ve genişletilmiş hallerini, teknik bilgi pencerelerini ve yeni sidebar düzenini gösteren ekran görüntümüz:

![Premium KriptoFlow Arayüzü](frontend/public/premium_ux.png)

*(Görselde minimize durumdaki **TinyJAMBU** (🎺), tam ekran modundaki **Romulus-N** (🏛️), help-panel açık durumdaki **ChaCha20** (⚡) ve sol tarafta güncellenmiş yeni profesyonel listemiz gösterilmektedir.)*

