# Erdem Tekstil Üretim Paneli — Kurulum

Uygulama ücretsiz servislerle çalışır:
- **Firebase:** kayıtlar ve Google ile giriş. Ücretsiz plan, kredi kartı gerekmez.
- **GitHub Pages:** uygulamanın internet adresi.

## 1. Firebase projesi (console.firebase.google.com)

1. **Proje ekle.** Adı `erdem-uretim` olsun. Google Analytics'i kapatın.
2. **Giriş yöntemini açın:** Derleme › Authentication › Başlayın.
   - Google'ı seçip Etkinleştir'e basın.
   - Destek e-postasını seçip Kaydet'e basın.
3. **Veritabanını oluşturun:** Derleme › Firestore Database › Veritabanı oluştur.
   - Konum: `europe-west3 (Frankfurt)`.
   - "Üretim modunda başlat"ı seçin.
4. **Kuralları yükleyin:** Firestore › Kurallar sekmesi.
   - Oradaki her şeyi silin ve `firestore.rules` dosyasının içeriğini yapıştırın.
   - Dosyadaki `sahip@ornek.com` yerine kendi e-posta adresinizi yazın.
   - Yayınla'ya basın.
5. **Web uygulamasını ekleyin:** Proje ayarları (dişli) › Genel › Uygulamalarınız › Web simgesi (`</>`).
   - Bir takma ad verip Kaydet'e basın.
   - Görünen `firebaseConfig` bilgilerini (`apiKey`, `authDomain`, `projectId`, `appId`) `config.js` dosyasına yazın.
   - `sahipEposta` alanına da 4. adımdaki adresinizi yazın.
6. **Adresi yetkilendirin:** Authentication › Ayarlar › Yetkili alan adları › Alan adı ekle.
   - Uygulamanın adresini girin, örneğin `kullaniciadi.github.io`.

## 2. Yayına alma (GitHub Pages)

1. GitHub'da `erdem-uretim` adında **herkese açık (Public)** bir depo açın.
2. Bu klasördeki dosyaları depoya yükleyin.
3. Depoda Settings › Pages bölümüne girin.
   - Branch olarak `main`, klasör olarak `/ (root)` seçip Save'e basın.
4. Birkaç dakika sonra uygulama `https://kullaniciadi.github.io/erdem-uretim/` adresinde açılır.

Kodun herkese açık olması sorun değil. Kayıtlar kodda değil, Firebase'de durur. Onları yalnız görevi olan kişiler görebilir; bunu yayınladığınız kurallar sağlar.

## 3. Telefona kurma

- **Android (Chrome):** Adresi açın, sağ üstteki menüden "Ana ekrana ekle" ya da "Uygulamayı yükle"yi seçin.
- **iPhone (Safari):** Adresi açın, Paylaş › "Ana Ekrana Ekle"yi seçin.

## 4. İlk kullanım

1. **Siz girin.** Sahip olarak Google ile giriş yapın ve **Yönetim**'i seçin.
2. **Adresi paylaşın.** Çalışanlara adresi gönderin. Her çalışan kendi Google hesabıyla girer ve görevini seçer.
3. **Onaylayın.** Roller sekmesinde "Onay bekleyen" listesinden onaylayın. Kişi adları gösterilmez; çalışanlar "Kişi 1", "Kişi 2" diye görünür.

## Ücretsiz planın sınırları

| Sınır | Ücretsiz planda |
| --- | --- |
| Okuma | Günde 50.000 |
| Yazma | Günde 20.000 |
| Depolama | 1 GB |

- **Okumayı azaltmak için:** Biten föyleri **arşivleyin**. Arşivdeki föylerin kayıtları telefonlara yüklenmez ve okuma harcamaz. Tam yedek her şeyi içerir.
- **Kullanımı izleme:** Firebase konsolunda Firestore › Kullanım sekmesinden bakabilirsiniz.
- **Sınır aşılırsa:** Kayıtlar o gün için durur, ertesi gün kendiliğinden açılır. Ücret çıkmaz.

## Yedek

Gözden kaçanlar ekranının altındaki "Raporlar, son işlemler ve yedek" bölümünü açın; "Tam yedek (JSON)" düğmesi bütün kayıtları indirir. Haftada bir yedek alın.
