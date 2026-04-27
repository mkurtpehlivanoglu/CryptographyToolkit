# Grain-128AEAD Görsel Şifreleme Arayüzü

Bu proje, **Grain-128AEAD algoritmasının görsel olarak çalıştırılmasını ve anlaşılmasını** amaçlayan bir kriptografi uygulamasıdır.

## Proje Ekibi
Grup A
grup:3 2 6 4
> Not: Frontend tarafındaki `grain128.ts` dosyası eğitim ve görselleştirme amaçlı basitleştirilmiş/mock bir uygulamadır. Gerçek kriptografik çıktı için backend tarafındaki DLL entegrasyonu veya takım arkadaşları tarafından tamamlanacak algoritma kodları kullanılmalıdır.


---

## Proje Yapısı

```text
Kriptoquiz1-main/
│
├── backend/
│   └── api/
│       ├── grain.dll
│       ├── quiz2.py
│       ├── cpp_to_dll_conversion
│       └── x64/
│           ├── api.h
│           ├── grain128aead-v2_opt.cpp
│           └── grain128aead-v2_opt.h
│
└── frontend/
    ├── package.json
    ├── vite.config.ts
    ├── tailwind.config.js
    ├── index.html
    └── src/
        ├── App.tsx
        ├── main.tsx
        ├── crypto/
        │   ├── grain128.ts
        │   └── utils.ts
        ├── components/
        │   ├── canvas/
        │   │   └── FlowCanvas.tsx
        │   ├── nodes/
        │   │   ├── BaseNode.tsx
        │   │   ├── Grain128Node.tsx
        │   │   ├── InputNode.tsx
        │   │   ├── KeyNode.tsx
        │   │   └── OutputNode.tsx
        │   └── sidebar/
        │       ├── Sidebar.tsx
        │       └── ToolItem.tsx
        ├── hooks/
        │   └── useFlowStore.ts
        └── types/
            └── nodes.ts
```

> Not: Klasördeki bazı C/C++ dosya adlarında `v2` ifadesi bulunabilir. Bu README’de anlatılan uygulama akışı **Grain-128AEAD** kullanımı üzerine hazırlanmıştır. Kullanılan DLL’in hangi sürüme ait olduğu test vektörleriyle ayrıca doğrulanmalıdır.

---

## Kullanılan Teknolojiler

### Frontend

- React
- TypeScript
- Vite
- Tailwind CSS
- React Flow / `@xyflow/react`
- Lucide React ikonları

### Backend / Algoritma Entegrasyonu

- Python
- `ctypes`
- C/C++ DLL entegrasyonu
- Grain-128AEAD algoritması

---

## Projenin Amacı

Bu uygulamanın amacı, kullanıcıdan alınan kriptografik girdilerle **Grain-128AEAD** algoritmasının çalışma sürecini görsel olarak temsil etmektir.

Arayüzde kullanıcı, node tabanlı bir akış üzerinden algoritmanın girdilerini bağlayarak şifreleme sürecini görsel olarak takip edebilir.

Temel girdiler:

- **Key**
- **IV / Nonce**
- **Plaintext**
- **Associated Data**
- **Ciphertext**
- **Authentication Tag / MAC**

Frontend tarafında kullanıcı key, IV/nonce, plaintext ve isteğe bağlı associated data node’larını Grain node’una bağlar. Daha sonra çalıştırma işlemiyle şifreleme sonucu ve tag çıktısı görüntülenir.

---

## Grain-128AEAD Hakkında Kısa Bilgi

Grain-128AEAD, hafif kriptografi alanında kullanılan bit-tabanlı bir stream cipher ve authenticated encryption algoritmasıdır.

AEAD yapısı sayesinde iki işlemi birlikte sağlar:

1. **Encryption:** Plaintext verisini ciphertext’e dönüştürür.
2. **Authentication:** Verinin değiştirilmediğini doğrulamak için tag/MAC üretir.

Temel kavramlar:

| Kavram | Açıklama |
|---|---|
| Key | Şifreleme için kullanılan gizli anahtar |
| IV / Nonce | Aynı key ile tekrar kullanılmaması gereken başlangıç değeri |
| Plaintext | Şifrelenecek açık metin |
| Associated Data | Şifrelenmeyen fakat doğrulama tag’ine dahil edilen veri |
| Ciphertext | Şifrelenmiş çıktı |
| Tag / MAC | Verinin değiştirilmediğini doğrulamak için kullanılan kimlik doğrulama çıktısı |

---

## Girdi ve Çıktı Uzunlukları

`api.h` dosyasındaki değerlere göre temel uzunluklar:

| Alan | Uzunluk |
|---|---:|
| Key | 128 bit = 16 byte |
| Nonce / IV | 96 bit = 12 byte |
| nsec | 0 byte, kullanılmıyor |
| Tag / MAC | 64 bit = 8 byte |
| Associated Data | Değişken uzunluk |
| Plaintext | Değişken uzunluk |

Şifreleme çıktısı şu yapıdadır:

```text
ciphertext + tag
```

Tag uzunluğu 8 byte olduğu için hex çıktıda:

```text
son 16 hex karakter = tag
önceki kısım = ciphertext
```

Örnek:

```text
Ciphertext + Tag:
e9cf669edce2d519a6f8f7e4c7538e74fe1ef602ae8052281a29d5413e

Ciphertext:
e9cf669edce2d519a6f8f7e4c7538e74fe1ef602ae

Tag:
8052281a29d5413e
```

---

## Frontend Kurulumu ve Çalıştırma

Öncelikle `frontend` klasörüne girin:

```bash
cd frontend
```

Gerekli paketleri yükleyin:

```bash
npm install
```

Projeyi geliştirme modunda başlatın:

```bash
npm run dev
```

Terminalde verilen localhost adresini tarayıcıda açın. Genellikle şu adreste çalışır:

```text
http://localhost:5173
```

---

## Frontend Komutları

| Komut | Açıklama |
|---|---|
| `npm install` | Bağımlılıkları yükler |
| `npm run dev` | Geliştirme sunucusunu başlatır |
| `npm run build` | Production build oluşturur |
| `npm run preview` | Build edilmiş projeyi önizler |
| `npm run lint` | Kod kalitesi kontrolü yapar |

---

## Frontend Kullanım Akışı

1. Uygulamayı çalıştırın.
2. Sol menüden gerekli node’ları canvas alanına ekleyin.
3. Key node’unu Grain node’undaki `Key` girişine bağlayın.
4. IV / Nonce node’unu Grain node’undaki `IV` girişine bağlayın.
5. Plaintext node’unu Grain node’undaki `Plaintext` girişine bağlayın.
6. İsteğe bağlı olarak Associated Data node’unu bağlayın.
7. `Run` butonuna basın.
8. Ciphertext ve tag çıktısını output node’larında görüntüleyin.

---

## Backend Kullanımı

Backend tarafında `backend/api/quiz2.py` dosyası, Python `ctypes` kütüphanesi ile `grain.dll` dosyasını çağırmak için hazırlanmıştır.

Dosya içinde kullanılan temel fonksiyon:

```python
fonksiyon(message, associated_data, key, nonce)
```

Bu fonksiyona gönderilen veriler **bytes** tipinde olmalıdır.

| Parametre | Tip | Açıklama |
|---|---|---|
| `message` | `bytes` | Şifrelenecek plaintext |
| `associated_data` | `bytes` | Şifrelenmeyen ama MAC hesabına dahil edilen veri |
| `key` | `bytes` | 16 byte anahtar |
| `nonce` | `bytes` | 12 byte nonce / IV |

---

## Backend Örnek Kullanım

```python
message = "Merhaba Grain-128AEAD".encode("utf-8")
associated_data = "header-data".encode("utf-8")

key = bytes.fromhex("000102030405060708090a0b0c0d0e0f")
nonce = bytes.fromhex("000102030405060708090a0b")

result = fonksiyon(
    message=message,
    associated_data=associated_data,
    key=key,
    nonce=nonce
)

print(result)
```

Fonksiyon başarılı çalışırsa şu formatta çıktı döndürür:

```json
{
  "ciphertext": "...",
  "tag": "..."
}
```

Daha detaylı çıktı formatı şu şekilde de kullanılabilir:

```json
{
  "success": true,
  "algorithm": "Grain-128AEAD",
  "ciphertext": "e9cf669edce2d519...",
  "tag": "8052281a29d5413e",
  "ciphertext_with_tag": "e9cf669edce2d519...8052281a29d5413e",
  "key_length": 16,
  "nonce_length": 12,
  "tag_length": 8
}
```

---

## Python Backend İçin Önerilen DLL Yolu

`quiz2.py` içinde DLL yolu bilgisayara özel sabit path olarak yazılmamalıdır.

Yanlış kullanım:

```python
lib = ctypes.CDLL("C:/Users/HP/Desktop/VSCODE_FILES/kripto_quizler_github/grain.dll")
```

Daha taşınabilir kullanım:

```python
from pathlib import Path
import ctypes

dll_path = Path(__file__).parent / "grain.dll"
lib = ctypes.CDLL(str(dll_path))
```

Bu kullanımda `grain.dll`, `quiz2.py` ile aynı klasörde bulunmalıdır:

```text
backend/
└── api/
    ├── quiz2.py
    └── grain.dll
```

---

## Python Tarafında Veri Dönüşümleri

Frontend’den veya kullanıcıdan gelen veriler genellikle string olarak gelir. DLL fonksiyonuna göndermeden önce bytes tipine çevrilmelidir.

### Text mesajı bytes yapma

```python
message = "Merhaba".encode("utf-8")
```

### Associated Data bytes yapma

```python
associated_data = "header-data".encode("utf-8")
```

### Hex key değerini bytes yapma

```python
key = bytes.fromhex("000102030405060708090a0b0c0d0e0f")
```

### Hex nonce değerini bytes yapma

```python
nonce = bytes.fromhex("000102030405060708090a0b")
```

### Dosya içeriğini bytes olarak okuma

```python
with open("ornek.txt", "rb") as file:
    message = file.read()
```

---

## Padding Notu

`crypto_aead_encrypt` fonksiyonu kullanıldığı için Python tarafında veya frontend tarafında manuel padding yapılmaz.

Doğru kullanım:

```python
message = "Merhaba".encode("utf-8")
```

Yanlış kullanım:

```python
message = "Merhaba".encode("utf-8") + b"\x80"
```

Padding, AD işleme ve tag üretimi DLL içindeki AEAD implementasyonu tarafından yapılır.

---

## Backend Test Örneği

Aşağıdaki örnek, DLL üzerinden şifreleme yapıldığını test etmek için kullanılabilir:

```python
message = "Merhaba Grain-128AEAD".encode("utf-8")
associated_data = "header-data".encode("utf-8")

key = bytes.fromhex("000102030405060708090a0b0c0d0e0f")
nonce = bytes.fromhex("000102030405060708090a0b")

result = fonksiyon(
    message=message,
    associated_data=associated_data,
    key=key,
    nonce=nonce
)

print("Ciphertext:", result["ciphertext"])
print("Tag:", result["tag"])
```

Örnek çıktı:

```text
Encryption successful!
Message length: 21 bytes
Ciphertext length including tag: 29 bytes

Ciphertext:
e9cf669edce2d519a6f8f7e4c7538e74fe1ef602ae

Tag:
8052281a29d5413e
```

Mesaj uzunluğu 21 byte olduğu için toplam çıktı uzunluğu:

```text
21 byte ciphertext + 8 byte tag = 29 byte
```

---

## Backend Entegrasyon Mantığı

Frontend tarafında kullanıcıdan alınan girdiler backend’e gönderilmeden önce uygun formata çevrilmelidir.

Örnek dönüşüm mantığı:

```python
message = plaintext_input.encode("utf-8")
associated_data = associated_data_input.encode("utf-8")
key = bytes.fromhex(key_hex_input)
nonce = bytes.fromhex(nonce_hex_input)
```

Dosya sürükle-bırak ile gelen veri için:

```python
message = uploaded_file.read()
```

Daha sonra şifreleme fonksiyonu çağrılır:

```python
result = fonksiyon(
    message=message,
    associated_data=associated_data,
    key=key,
    nonce=nonce
)
```

---

## Dikkat Edilmesi Gerekenler

- Aynı key ve nonce çifti tekrar kullanılmamalıdır.
- Associated Data şifrelenmez, yalnızca doğrulama tag’ine dahil edilir.
- Frontend içindeki mock algoritma gerçek kriptografik güvenlik sağlamaz.
- Gerçek çıktı için backend tarafındaki DLL entegrasyonu kullanılmalıdır.
- DLL dosyası Windows ortamı için hazırlanmış olabilir; farklı işletim sistemlerinde yeniden derleme gerekebilir.
- `grain.dll` ile Python mimarisi uyumlu olmalıdır. Örneğin Python 64-bit ise DLL de 64-bit olmalıdır.
- DLL dosyası başka bağımlılıklara sahipse, gerekli DLL dosyaları da aynı klasöre eklenmelidir.
- Kullanılan DLL’in Grain-128AEAD mi yoksa farklı bir varyant mı olduğu test vektörleriyle doğrulanmalıdır.

---

## Geliştirme Notları

Bu proje şu anda eğitim ve prototip amaçlıdır. Frontend tarafında görsel akış oluşturulmuş, backend tarafında ise gerçek Grain algoritmasını çağırmak için DLL entegrasyonu denenmiştir.

Önerilen geliştirme adımları:

1. Backend için FastAPI servisi oluşturulması
2. Frontend’den backend’e HTTP isteği gönderilmesi
3. Key, nonce, plaintext ve associated data doğrulamalarının backend tarafında yapılması
4. Gerçek Grain DLL çıktısının response olarak dönmesi
5. Test vektörleriyle algoritmanın doğrulanması
6. Decryption ve MAC verification fonksiyonlarının da backend’e eklenmesi

---

## Örnek API Response Formatı

İleride backend API yazıldığında response formatı şu şekilde olabilir:

```json
{
  "success": true,
  "algorithm": "Grain-128AEAD",
  "ciphertext": "e9cf669edce2d519a6f8f7e4c7538e74fe1ef602ae",
  "tag": "8052281a29d5413e",
  "ciphertext_with_tag": "e9cf669edce2d519a6f8f7e4c7538e74fe1ef602ae8052281a29d5413e",
  "message_length": 21,
  "ciphertext_length": 21,
  "tag_length": 8,
  "key_length": 16,
  "nonce_length": 12
}
```

---

## Lisans

Bu proje ders/proje çalışması kapsamında hazırlanmıştır. Kullanım ve paylaşım koşulları proje ekibi tarafından belirlenmelidir.
