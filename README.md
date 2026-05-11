Grup-B: Grup-8, Grup-6, Grup-2, Grup-1

# Kripto Workflow Arayüzü

Sürükle-bırak node editörü ile **AEAD**, **hash** ve **stream cipher** akışlarını denemenizi sağlayan bir monorepo. Arayüz **Vite + React + TypeScript** ve **React Flow** üzerinde çalışır; AEAD ve çoğu motor tarayıcıda **WebAssembly** (Emscripten) ile yüklenir, yüklenemezse **stub** moduna düşer. **Grain**, **Mickey 2.0**, **Trivium**, **E0** ve **A5/1** stream şifreleri bu repoda ek olarak **TypeScript** (ve isteğe bağlı C/WASM) ile çalışır.

## Desteklenen algoritmalar (özet)

| Kategori | Algoritmalar |
|----------|----------------|
| **AEAD** | PHOTON-Beetle, Elephant v2, TinyJAMBU v2, Romulus, SCHWAEMM v2 |
| **Hash** | ESCH256 / ESCH384 (Sparkle) |
| **Stream** | Grain (eSTREAM v1), Mickey 2.0, Trivium, E0 (Bluetooth), A5/1 (GSM) |

Paletten **AEAD** üst klasörü altında aileler (PHOTON-Beetle, Elephant, …) ayrı ayrı açılır; **Stream Ciphers** altında beş stream düğümü bir aradadır.

---

## Stream cipher’lar (detay)

Canvas’ta aynı anda tek bir “motor türü” seçilir: örneğin yalnızca **Trivium** veya yalnızca **A5/1** grafiği çalıştırılmalıdır (birden fazla farklı şifreleme/stream düğümü karışık graflarda öngörülmeyen önceliklere yol açabilir).

Ortak kavramlar:

- **Padding:** Şifreleme/stream düğümüne bağlı **Padding** düğümü varsa metin (ve AEAD’de AD) 16 bayt hizasına tamamlanır; stream’lerde anahtar/IV hedef uzunluklarına göre doldurulabilir.
- **Text Input bağlantısı:** Birçok stream’de metin düğümünün stream bloğuna **kenarla bağlı** olup olmaması çıktı biçimini değiştirir (aşağıda madde madde).
- **Keystream log uzunluğu (Trivium, E0, A5/1):** `keystream(hex)` satırı **her zaman 16 bayt** (ilk 16 keystream baytı) gösterilir; gerekirse içeride düz metin sıfırlarla uzatılarak aynı akışta üretim yapılır.

### Grain (eSTREAM v1 stream) — `grain-stream`

| Girdi | Blok | Boyut | Not |
|-------|------|-------|-----|
| Anahtar | **Key Input** | **10 bayt** | ASCII veya hex |
| IV | **IV Input** | **8 bayt** | ASCII veya hex |
| Düz metin | **Text Input** | isteğe bağlı | Bağlı değil veya boşsa 16 bayt sıfır varsayılır |

- Çıktı: `ciphertext(hex)`; kimlik doğrulama etiketi yok (`tag(hex): (none — stream cipher, …)`).
- Motor: WASM + stub (`@toolkit/crypto-grain`).

### Mickey 2.0 Stream — `mickey20-stream`

| Girdi | Blok | Boyut | Not |
|-------|------|-------|-----|
| Anahtar | **Key Input** | **10 bayt** | |
| IV | **IV Input** | **10 bayt** (padding ile) veya **1–10 bayt** (padding kapalıyken aralık) | Uzunluk kısıtı için runtime’daki `parseMickeyIvInput` davranışına bakın |
| Düz metin | **Text Input** | isteğe bağlı | Bağlı değil/boş → 16 bayt sıfır |

- Çıktı: `ciphertext(hex)`; etiket yok.

### Trivium — `trivium-stream`

| Girdi | Blok | Boyut | Not |
|-------|------|-------|-----|
| Anahtar | **Key Input** | **10 bayt** (80 bit) | |
| IV | **IV Input** | **10 bayt** (80 bit) | |
| Düz metin | **Text Input** | isteğe bağlı | |

Davranış:

- **Text stream’e bağlı değil veya boş:** Yalnızca **`keystream(hex)`** (16 bayt, sıfır plaintext ile üretim).
- **Text bağlı ve dolu:** **`ciphertext(hex)`** (gerçek mesaj uzunluğu) **ve** **`keystream(hex)`** (16 bayt).
- Motor: WASM + stub (`@toolkit/crypto-trivium`).

### E0 (Bluetooth) — `e0-stream`

| Girdi | Blok | Boyut | Not |
|-------|------|-------|-----|
| K_c / RAND | **Key Input** | **16 bayt** | 128 bit oturum anahtarı |
| BD_ADDR ∥ Master CLK | **IV Input** | **10 bayt** toplam | İlk **6 bayt** BD_ADDR, son **4 bayt** CLK (birleşik tek IV alanı) |
| Düz metin | **Text Input** | isteğe bağlı | |

Loglarda ayrıca şu özet satırları yazılır: `[INPUT] K_c / RAND`, `[INPUT] BD_ADDR`, `[INPUT] Master CLK`, `[INPUT] plaintext (effective, …)`.

- Trivium ile aynı **çift çıktı / yalnız keystream** kuralı ve **16 bayt keystream log** kuralı geçerlidir.
- Motor: saf TypeScript (`@toolkit/crypto-e0`); isteğe bağlı C kaynakları ve `npm run build:wasm --workspace @toolkit/crypto-e0` ile WASM üretilebilir.

### A5/1 (GSM) — `a51-stream`

| Girdi | Blok | Boyut / aralık | Not |
|-------|------|----------------|-----|
| K (Kc) | **Key Input** | **8 bayt** (64 bit) | |
| Frame numarası | **Nonce Input** | **0 … 2²²−1** (22 bit) | Ondalık, `0x…` hex veya uygun hex string; `parseFrameNumber` ile okunur |
| Düz metin | **Text Input** | isteğe bağlı | |

- Text bağlı değil/boş: yalnızca sabit uzunlukta `keystream(hex)`; bağlı ve dolu: `ciphertext(hex)` + aynı keystream log satırı.
- Ek log: **GSM 228 bit** keystream özeti — **A→B** (downlink) ve **B→A** (uplink), 114+114 bit MSB paketli hex.
- Motor: saf TypeScript (`@toolkit/crypto-a51`).

---

## AEAD parametreleri (tablo)

| Aile | Arayüz blokları | Anahtar / nonce (padding kapalıyken) | Etiket boyutu |
|------|-----------------|--------------------------------------|---------------|
| PHOTON-Beetle | PHOTON-Beetle Encrypt | 16 / 16 bayt | Spesifikasyona uygun |
| Elephant v2 | Elephant-160 / 176 / 200 Encrypt (v2) | 16 / 12 bayt | 200: 16 bayt; 160/176: 8 bayt |
| TinyJAMBU v2 | TinyJAMBU-128 / 192 / 256 Encrypt (v2) | 16 / 24 / 32 bayt (anahtar); nonce 12 bayt | 8 bayt |
| Romulus | Romulus-N / Romulus-T / Romulus-M Encrypt | 16 / 16 bayt | 16 bayt |
| SCHWAEMM v2 | SCHWAEMM 128-128, 192-192, 256-128, 256-256 (v2) | Anahtar: 16, 24, 16, 32; nonce: 16, 24, 32, 32 bayt | 16, 24, 16, 32 bayt |
| ESCH (Sparkle hash) | ESCH Hash (256+384) | Yalnızca mesaj (plaintext); AEAD anahtar/nonce kullanılmaz | Çıktı: `esch256` ve `esch384` özetleri |

Canvas’ta **tek bir aktif AEAD ailesi** seçilir. **ESCH Hash** yalnız başına kullanıldığında salt hash iş akışı çalışır; bir AEAD düğümüyle birlikte eklenirse logda ek olarak ESCH özetleri üretilir.

PHOTON-Beetle şifrelemesinde ek olarak **Photon hash** log satırı yazılır.

---

## Özellikler

- Paletten blok ekleme, kenarlarla veri akışı (`Key Input`, `Nonce Input`, `IV Input`, `Text Input`, `Associated Data`, `Padding`, şifreleme/stream düğümü, `Output`)
- **AEAD** palet düzeni: üstte **AEAD** klasörü, içinde aileler (PHOTON-Beetle, Elephant, …)
- Koşullu **Padding** düğümü: metin ve AD’yi 16 baytlık blok sınırına tamamlar; anahtar/nonce hedef uzunluklarına göre doldurur
- **Runtime** paneli: `engine mode` (wasm | stub | typescript | pure-ts), algoritma adı, padding durumu, hex çıktılar

---

## Proje yapısı

| Yol | İçerik |
|-----|--------|
| `apps/web` | Web uygulaması (Vite, React) |
| `packages/core` | `BlockType`, workflow graf tipleri |
| `packages/blocks` | Palet kataloğu ve blok fabrikası |
| `packages/runtime` | Graf yürütme ve log üretimi |
| `packages/crypto-photon` | PHOTON-Beetle WASM + stub |
| `packages/crypto-elephant` | Elephant v2 WASM + stub |
| `packages/crypto-tinyjambu` | TinyJAMBU v2 WASM + stub |
| `packages/crypto-romulus` | Romulus N/T/M WASM + stub |
| `packages/crypto-sparkle` | SCHWAEMM v2 + ESCH256/384 WASM + stub |
| `packages/crypto-grain` | Grain v1 stream WASM + stub |
| `packages/crypto-mickey` | Mickey 2.0 stream WASM + stub |
| `packages/crypto-trivium` | Trivium stream WASM + stub |
| `packages/crypto-e0` | E0 Bluetooth stream (TS; isteğe bağlı WASM) |
| `packages/crypto-a51` | A5/1 GSM stream (saf TS) |

### Harici / gömülü C kaynakları (WASM derlemesi için)

- `photon-beetle/` — PHOTON-Beetle referans implementasyonu (depoda)
- `tinyjambu/`, `romulus/`, `sparkle/` — ilgili LWC referansları (depoda)
- `../elephant/elephant/` — Elephant v2 kaynakları (**depo kökünün bir üst dizininde** `elephant/elephant` beklenir)

Kök `package.json` adı: **`kripto-workspace`**.

---

## Kurulum

```bash
npm install
```

## Geliştirme

```bash
npm run dev
```

(`web` workspace üzerinde `vite` çalışır.)

## Üretim derlemesi

```bash
npm run build
```

## WASM derleme

**Emscripten** gerekir: `emcc` PATH’te olmalı (Windows’ta scriptler ayrıca `EMSDK` veya `C:\emsdk\...` yolunu dener).

Her paket kendi PowerShell scriptini çalıştırır:

```bash
npm run build:wasm --workspace @toolkit/crypto-photon
npm run build:wasm --workspace @toolkit/crypto-elephant
npm run build:wasm --workspace @toolkit/crypto-tinyjambu
npm run build:wasm --workspace @toolkit/crypto-romulus
npm run build:wasm --workspace @toolkit/crypto-sparkle
npm run build:wasm --workspace @toolkit/crypto-grain
npm run build:wasm --workspace @toolkit/crypto-mickey
npm run build:wasm --workspace @toolkit/crypto-trivium
npm run build:wasm --workspace @toolkit/crypto-e0
```

Çıktılar `apps/web/public/` altında üretilir (örnekler):

- `photon_beetle_wasm.js` / `.wasm`
- `elephant160_wasm.js`, `elephant176_wasm.js`, `elephant200_wasm.js` (ve `.wasm`)
- `tinyjambu128_wasm.js`, `tinyjambu192_wasm.js`, `tinyjambu256_wasm.js`
- `romulusn_wasm.js`, `romulust_wasm.js`, `romulusm_wasm.js`
- `schwaemm128128_wasm.js`, `schwaemm192192_wasm.js`, `schwaemm256128_wasm.js`, `schwaemm256256_wasm.js`
- `esch256_hash_wasm.js`, `esch384_hash_wasm.js`
- `grain_stream_wasm.js` (Grain), `mickey20_wasm.js`, `trivium_wasm.js`, `e0_wasm.js` (E0, script çalıştırıldıysa)

---

## Örnek AEAD bağlantısı

Genel desen:

1. `Key Input` → (isteğe bağlı) `Padding` → şifreleme düğümü  
2. `Nonce Input` → (isteğe bağlı) `Padding` → şifreleme düğümü  
3. `Text Input` → (isteğe bağlı) `Padding` → şifreleme düğümü  
4. `Associated Data` → (isteğe bağlı) `Padding` → şifreleme düğümü  
5. Şifreleme düğümü → `Output`  
6. **Run Workflow**

KAT doğrulaması yaparken ilgili algoritma için tablodaki **tam uzunluklarda** anahtar/nonce kullanın ve mümkünse **Padding düğümünü kullanmayın**.

---

## Örnek stream bağlantısı

1. Paletten **Stream Ciphers** → ilgili stream düğümünü ekleyin.  
2. **Key Input** (ve gerekiyorsa **IV Input** veya **Nonce Input**) değerlerini tabloya göre girin; kenarla stream düğümüne bağlayın (bağlama zorunlu değilse bile runtime genelde ilk ilgili bloktan okur — tutarlılık için bağlamanız önerilir).  
3. **Text Input**’u isteğe bağlı bağlayın; Trivium/E0/A5/1’de bağlantı çıktı modunu değiştirir.  
4. **Run Workflow**

---

## Padding davranışı (özet)

Padding **kapalı** iken yukarıdaki tablolardaki bayt uzunluklarına uyun.

Padding **açık** iken (şifreleme/stream veya ESCH düğümüne bağlı `Padding`):

- Anahtar ve nonce (veya IV), seçilen varyantın hedef uzunluğuna sıfırlarla tamamlanır.
- Metin ve ilişkili veri 16 baytlık blok hizasına sıfırlarla tamamlanır; boşsa 16 bayt sıfır blok üretilir.

Bağımsız / yanlış bağlanmış padding düğümleri aktif akışı etkilemez (yalnızca hedef şifreleme veya ESCH hash düğümüne giden yol sayılır).

---

## ESCH yalnız hash akışı

- `Text Input` ve `ESCH Hash (256+384)` ekleyin; isteğe bağlı olarak `Padding` yalnızca metne uygulanır.
- Logda `esch256_hash(hex)` ve `esch384_hash(hex)` görürsünüz.

---

## Loglar

- `engine mode: wasm | stub | typescript | pure-ts` ve gerekirse `engine note`
- `algorithm: ...` (ör. `trivium-stream`, `e0-bluetooth-stream`, `a5/1-stream`, `elephant160v2`, `esch256v2+esch384v2`)
- Padding kullanıldıysa etkin girdi hex satırları
- AEAD için `ciphertext(hex)`, `tag(hex)`; PHOTON için ek `hash(hex)`; stream’lerde etiket yok satırı; isteğe bağlı ESCH satırları
- E0 için `[INPUT] K_c`, `BD_ADDR`, `Master CLK` ayrıntıları; A5/1 için GSM 228 bit A→B / B→A satırları

---

## Grup tarafından eklenen test vektör dosyaları (depo kökü)

Aşağıdaki `.txt` dosyaları **depo kökünde** (`CryptographyToolkit-grupB-2/`) bulunur; arayüz bunları otomatik yüklemez — değerleri **Key / IV / Nonce / Text** bloklarına manuel aktararak veya karşılaştırma için kullanın.

| Dosya yolu | İlgili algoritma | İçerik özeti |
|------------|------------------|--------------|
| `grain_test.txt` | Grain (eSTREAM v1) | Örnek key / IV / keystream satırları |
| `mickey_test.txt` | Mickey 2.0 | Örnek key / IV / keystream |
| `trivium_test_vectors.txt` | Trivium | Yapılandırılmış test vektörleri (plaintext, key, IV, beklenen keystream/ciphertext) |
| `test_verileri_E0.txt` | E0 (Bluetooth) | K_c, BD_ADDR, CLK, plaintext, keystream, ciphertext örnek satırları |
| `a5-1_test.txt` | A5/1 (GSM) | key, frame, A→B/B→A 228 bit, plaintext/ciphertext örnekleri |

---

## Elephant KAT doğrulaması (adım adım)

1. Tuvali temizleyin.  
2. Yalnızca: `Key Input`, `Nonce Input`, `Text Input`, `Associated Data`, test edeceğiniz Elephant düğümü, `Output`.  
3. **Padding eklemeyin.**  
4. KAT’tan Key / Nonce / PT / AD değerlerini girin.  
5. **Run Workflow**; `engine mode: wasm` ve `ciphertext(hex)` / `tag(hex)` değerlerini KAT ile karşılaştırın.

---

## Sık karşılaşılan durumlar

- KAT sırasında padding log satırları görüyorsanız akışta hâlâ padding etkisi vardır.  
- `engine mode: stub` ise WASM dosyalarını veya sunucunun `public` altındaki varlıkları kontrol edin.  
- Elephant-200 etiketi 16 bayt; 160 ve 176 için etiket 8 bayttır.

---

## Resmi test vektörleri (LWC `.txt` KAT dosyaları)

Yollar, **depo köküne göre** görecelidir (Elephant hariç; ayrı klonlanan `elephant/elephant` paketine göredir).

### PHOTON-Beetle

- AEAD (bu projede WASM: `photonbeetleaead128rate32v1`): `photon-beetle/Implementations/crypto_aead/photonbeetleaead128rate32v1/LWC_AEAD_KAT_128_128.txt`
- AEAD (diğer oran, `photonbeetleaead128rate128v1`): `photon-beetle/Implementations/crypto_aead/photonbeetleaead128rate128v1/LWC_AEAD_KAT_128_128.txt`
- Hash (`photonbeetlehash256rate32v1`, arayüzdeki Photon hash logu ile ilişkili): `photon-beetle/Implementations/crypto_hash/photonbeetlehash256rate32v1/LWC_HASH_KAT_256.txt`
- AEAD+hash birleşik varyantlar (referans):  
  `photon-beetle/Implementations/aead_hash/photonbeetleaead128rate32hash256rate32v1/LWC_AEAD_KAT_128_128.txt`,  
  `photon-beetle/Implementations/aead_hash/photonbeetleaead128rate32hash256rate32v1/LWC_HASH_KAT_256.txt`,  
  `photon-beetle/Implementations/aead_hash/photonbeetleaead128rate128hash256rate32v1/LWC_AEAD_KAT_128_128.txt`,  
  `photon-beetle/Implementations/aead_hash/photonbeetleaead128rate128hash256rate32v1/LWC_HASH_KAT_256.txt`

### Elephant v2

Harici repo kökü: `../elephant/elephant/` (WASM derlemesiyle aynı beklenti).

- `../elephant/elephant/Implementations/crypto_aead/elephant160v2/ref/LWC_AEAD_KAT_128_96.txt`
- `../elephant/elephant/Implementations/crypto_aead/elephant176v2/ref/LWC_AEAD_KAT_128_96.txt`
- `../elephant/elephant/Implementations/crypto_aead/elephant200v2/ref/LWC_AEAD_KAT_128_96.txt`

### TinyJAMBU v2

- `tinyjambu/Implementations/crypto_aead/tinyjambu128v2/LWC_AEAD_KAT_128_96.txt`
- `tinyjambu/Implementations/crypto_aead/tinyjambu192v2/LWC_AEAD_KAT_192_96.txt`
- `tinyjambu/Implementations/crypto_aead/tinyjambu256v2/LWC_AEAD_KAT_256_96.txt`

### Romulus (N / T / M)

Bu arayüzde kullanılan tek başına AEAD klasörleri:

- `romulus/Implementations/crypto_aead/romulusn/LWC_AEAD_KAT_128_128.txt`
- `romulus/Implementations/crypto_aead/romulust/LWC_AEAD_KAT_128_128.txt`
- `romulus/Implementations/crypto_aead/romulusm/LWC_AEAD_KAT_128_128.txt`

Romulus-H birleşik varyantlar (aynı depoda ek KAT’lar):  
`romulus/Implementations/crypto_aead/romulusn_romulush/LWC_AEAD_KAT_128_128.txt`,  
`romulus/Implementations/crypto_aead/romulusn_romulush/LWC_HASH_KAT_256.txt`,  
`romulus/Implementations/crypto_aead/romulust_romulush/LWC_AEAD_KAT_128_128.txt`,  
`romulus/Implementations/crypto_aead/romulust_romulush/LWC_HASH_KAT_256.txt`,  
`romulus/Implementations/crypto_aead/romulusm_romulush/LWC_AEAD_KAT_128_128.txt`,  
`romulus/Implementations/crypto_aead/romulusm_romulush/LWC_HASH_KAT_256.txt`,  
`romulus/Implementations/crypto_aead/romulush/LWC_HASH_KAT_256.txt`

### SCHWAEMM v2

- `sparkle/Implementations/crypto_aead/schwaemm128128v2/LWC_AEAD_KAT_128_128.txt`
- `sparkle/Implementations/crypto_aead/schwaemm192192v2/LWC_AEAD_KAT_192_192.txt`
- `sparkle/Implementations/crypto_aead/schwaemm256128v2/LWC_AEAD_KAT_128_256.txt`
- `sparkle/Implementations/crypto_aead/schwaemm256256v2/LWC_AEAD_KAT_256_256.txt`

### ESCH (Sparkle hash)

- `sparkle/Implementations/crypto_hash/esch256v2/LWC_HASH_KAT_256.txt`
- `sparkle/Implementations/crypto_hash/esch384v2/LWC_HASH_KAT_384.txt`

---

## Özet dokümantasyon (Markdown, Elephant)

- `docs/elephant160v2-test-vectors.md`
- `docs/elephant176v2-test-vectors.md`
- `docs/elephant200v2-test-vectors.md`
- `docs/elephantv2-article-findings.md`

---

## Notlar

- Girdiler hex olarak girilebilir (boşluklar temizlenir).  
- Elephant doğrulamasında üretim için `wasm` modu esas alınır.  
- Elephant v2 makale/README dönüşümü (harici repo): `../elephant/elephant/Documents/elephantv2.md`

---

## Son Eklenen Özellikler ve Algoritmalar

Bu oturumda eklenen yeni hash algoritmaları ve özellikler aşağıda özetlenmiştir:

### 1. Snefru Hash Entegrasyonu
- **Snefru** algoritması `snefru.c` kaynak kodundan saf TypeScript'e (`packages/crypto-snefru`) port edildi.
- 16 adet S-Box çıkarıldı ve 8-pass (Güvenlik Seviyesi 8) Snefru-128 algoritması tam olarak uygulandı.

### 2. Şifreleme Dışı (Non-Cryptographic) Hash Fonksiyonları
- **MurmurHash**, **CityHash** ve **xxHash** algoritmaları sisteme eklendi.
- UI üzerinden **Algorithm** (Murmur, City, xx), **Bit Genişliği** (32, 64, 128) ve **Seed** değerleri seçilebilir hale getirildi.

### 3. Parola Karma (Password Hashing) Algoritmaları
- **Bcrypt**, **Scrypt** ve **Argon2** (Argon2id) algoritmaları sisteme entegre edildi.
- Her biri için UI'da özel parametre ayarları eklendi:
  - **Bcrypt**: Cost (2^X iterasyon).
  - **Scrypt**: N (CPU/Memory Cost), r (Block Size), p (Parallelization).
  - **Argon2**: Memory (KB), Iterations, Parallelism.

### 4. Tiger Hash Geliştirmeleri
- Standart Tiger (192-bit) çıktısına ek olarak **Tiger-128** ve **Tiger-160** varyantları eklendi.
- UI üzerinden hangi bit genişliğinin üretileceği seçilebilir hale getirildi.

### 5. HAVAL Hash Entegrasyonu
- **HAVAL** algoritması UI ve runtime desteği ile birlikte eklendi.
- UI üzerinden **Pas Sayısı** (3, 4, 5) ve **Çıktı Uzunluğu** (128, 160, 192, 224, 256) seçilebilmektedir.
- *Not: HAVAL'ın çalışması için `haval_wasm.js` ve `.wasm` dosyalarının `apps/web/public` dizininde bulunması gerekmektedir.*
Tes Vektörleri:
Test Vectors for Scrypt  


   scrypt (P="", S="",
           N=16, r=1, p=1, dklen=64) =
   77 d6 57 62 38 65 7b 20 3b 19 ca 42 c1 8a 04 97
   f1 6b 48 44 e3 07 4a e8 df df fa 3f ed e2 14 42
   fc d0 06 9d ed 09 48 f8 32 6a 75 3a 0f c8 1f 17
   e8 d3 e0 fb 2e 0d 36 28 cf 35 e2 0c 38 d1 89 06

   scrypt (P="password", S="NaCl",
           N=1024, r=8, p=16, dkLen=64) =
   fd ba be 1c 9d 34 72 00 78 56 e7 19 0d 01 e9 fe
   7c 6a d7 cb c8 23 78 30 e7 73 76 63 4b 37 31 62
   2e af 30 d9 2e 22 a3 88 6f f1 09 27 9d 98 30 da
   c7 27 af b9 4a 83 ee 6d 83 60 cb df a2 cc 06 40

   scrypt (P="pleaseletmein", S="SodiumChloride",
           N=16384, r=8, p=1, dkLen=64) =
   70 23 bd cb 3a fd 73 48 46 1c 06 cd 81 fd 38 eb
   fd a8 fb ba 90 4f 8e 3e a9 b5 43 f6 54 5d a1 f2
   d5 43 29 55 61 3f 0f cf 62 d4 97 05 24 2a 9a f9
   e6 1e 85 dc 0d 65 1e 40 df cf 01 7b 45 57 58 87

   scrypt (P="pleaseletmein", S="SodiumChloride",
           N=1048576, r=8, p=1, dkLen=64) =
   21 01 cb 9b 6a 51 1a ae ad db be 09 cf 70 f8 81
   ec 56 8d 57 4a 2f fd 4d ab e5 ee 98 20 ad aa 47
   8e 56 fd 8f 4b a5 d0 9f fa 1c 6d 92 7c 40 f4 c3
   37 30 40 49 e8 a9 52 fb cb f4 5c 6f a7 7a 41 a4

**************************

TIGER TEST VEKTÖRLERİ

const testVectors = [
  { input: "",      expected: "3293AC630C13F0245F92BBB1766E16167A4E58492DDE73F3" },
  { input: "abc",   expected: "2AAB1484E8C158F2BFB8C5FF41B57A525129131C957B5F93" },
  { input: "Tiger", expected: "DD00230799F5009FEC6DEBC838BB6A27DF2B9D6F110C7937" },
];

Bcrypt Test Vektörleri
======================

Algoritma:
Bcrypt

Giriş Formatı:
- Password: Düz metin şifre
- Salt (Hex): 16 byte (32 karakter)
- Cost: İşlem maliyeti (work factor)
- Hash çıktısı: $2b$ formatında string

Test Vektörü 1
--------------
Password:
test1234

Cost:
4

Salt(Hex):
42424242424242424242424242424242

Beklenen Hash:
$2b$04$OiHAOiHAOiHAOiHAOiHAOevc4QDIoVl2iSO1FMNazJyYHdsgY.Fc2

Test Vektörü 2
--------------
Password:
password

Cost:
6

Salt(Hex):
42424242424242424242424242424242

Beklenen Hash:
$2b$06$OiHAOiHAOiHAOiHAOiHAOeaHx0f4SEAZfXfzei/oMQ5w0IT1.I/Y.


Argon2 Test Vektörleri
======================

Algoritma:
Argon2id

Giriş Formatı:
- Password: Düz metin şifre
- Salt (Hex): 16 byte (32 karakter)
- Memory (m): Bellek boyutu (KB)
- Iterations (t): Döngü sayısı
- Parallelism (p): Paralellik derecesi
- Hash çıktısı: $argon2id$ formatında string

Test Vektörü 1
--------------
Password:
test1234

Memory:
1024

Iterations:
2

Parallelism:
1

Salt(Hex):
42424242424242424242424242424242

Beklenen Hash:
$argon2id$v=19$m=1024,t=2,p=1$QkJCQkJCQkJCQkJCQkJCQg$djaAnLEsiG9bNNhjoj+xbZgRnj2O82iJ+PlQgFBww3Y

Test Vektörü 2
--------------
Password:
password

Memory:
4096

Iterations:
3

Parallelism:
2

Salt(Hex):
42424242424242424242424242424242

Beklenen Hash:
$argon2id$v=19$m=4096,t=3,p=2$QkJCQkJCQkJCQkJCQkJCQg$djaAnLEsiG9bNNhjoj+xbZgRnj2O82iJ+PlQgFBww3Y


**************
SNEFRU

/* Test Vector 1 */
Input String: "1\n"
Input Bytes (Hex): 31 0a
Output Hash (Hex): 44ec420ce99c1f62feb66c53c24ae453

/* Test Vector 2 */
Input String: "12\n"
Input Bytes (Hex): 31 32 0a
Output Hash (Hex): 7182051aa852ef6fba4b6c9c9b79b317

/* Test Vector 3 */
Input String: "123\n"
Input Bytes (Hex): 31 32 33 0a
Output Hash (Hex): bc3a50af82bf56d6a64732bc7b050a93



Test Seti: "hello" (Seed: 0)

MurmurHash,32,248bfa47
MurmurHash,64,8796771513b3773f
MurmurHash,128,3f77b3131577968748f5584365bd5447
CityHash,32,6ffa73c8
CityHash,64,7b565b5d00000000
CityHash,128,000000005d5b567b00000000b30b993d
xxHash,32,5fdd790a
xxHash,64,be12d30553e80497
xxHash,128,9704e85305d312beceb167f79d8b051b