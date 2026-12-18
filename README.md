# IMAX Player (Android TV · Box · Telefon)

## APK nasıl çıkarılır
1. Android Studio ile bu klasörü açın (File > Open). Gradle senkronu kendiliğinden yapılır.
2. Test için: **Build > Build APK(s)** → `app/build/outputs/apk/debug/app-debug.apk`
3. Yayın için: **Build > Generate Signed App Bundle / APK**

Paket adı: `com.imaxplayer.app` · Sürüm: 2.1.0 · minSdk 21

İlk derlemede Gradle, QR kütüphanesini (ZXing) internetten indirir; internet açık olmalı.

## Özellikler
- Açılışta IMAX logolu animasyon ("IMAX Premium dünyasına hoş geldiniz"), herhangi bir tuşla geçilir
- Telefondan liste ekleme: Listeler > QR ya da üst çubuktaki QR düğmesi. TV bir QR kod gösterir; telefon aynı Wi‑Fi'de okutur, formu doldurur, liste TV'ye düşer
- Arayüz: üst hap menü, hero afiş, canlı TV'de kategori / kanal / önizleme sütunları, poster ızgarası, sol menülü ayar sayfası, alttan açılan oynatma menüsü (OK tuşu ya da dokunma)
- Tema: Gece (IMAX), AMOLED, Okyanus, Gün batımı, Orman, Açık + 6 vurgu rengi + yazı boyutu
- Ayarlar her ekrandan açılır (⚙ düğmesi, kumandada MENU tuşu); yayın arkada oynarken değişiklikler anında uygulanır
- Oynatıcı seçimi: Dahili (hls.js / yerel) · VLC · MX Player · Sistem uygulama seçici
- EPG: Xtream `xmltv.php`, M3U başlığındaki `url-tvg`, ya da kendi XMLTV adresiniz (.xml / .xml.gz)
  - Kanal listesinde "şimdi / sonra", Rehber sekmesi, program paneli (Sarı tuş / GUIDE)
- Telefon: dokun = kontroller, yukarı/aşağı kaydır = kanal değiştir, sağa/sola = ileri/geri sar
- Kumanda: Kırmızı = favori, Yeşil = liste, Sarı = rehber, Mavi = ses/altyazı/kalite, MENU = ayarlar

## Logoyu değiştirmek
`app/src/main/res/mipmap-*/ic_launcher*.png` ve `drawable-xhdpi/banner.png` dosyalarını değiştirin
(Android Studio: sağ tık res > New > Image Asset ile tek resimden hepsi üretilir).

## Not
hls.js kütüphanesi internetten (cdnjs) yüklenir. Çevrimdışı kullanım için `hls.min.js` dosyasını
`assets/` içine koyup `app.js` içindeki adresi `hls.min.js` yapın.
