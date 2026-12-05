# HALO DRIFT

Çekirdeğin etrafında dönen bir ışık topusun. **Bas ve dışa süzül, bırak ve içe dön.**
Tek parmakla oynanan, 30–90 saniyelik ellerden oluşan neon bir arcade oyunu. Tüm grafikler kodla çizilir, tüm sesler Web Audio ile sentezlenir — tek bir görsel/ses dosyası yok.

## Nasıl oynanır
- Top çekirdeğin etrafında kendi kendine döner. Sen yalnızca **yarıçapı** kontrol edersin:
  - **Ekrana basılı tut** → dış yörüngeye süzülür.
  - **Bırak** → iç yörüngeye döner.
- **Kırmızı yaylar** iç ya da dış şeritte belirir (önce yanıp sönen çerçeve = uyarı). Boş şeride geç.
- 11. saniyeden sonra kenardan **kırmızı kırıklar** çekirdeğe doğru uçar; kenarda beliren ok nereden geleceğini gösterir.
- **Altın küreleri** topla. Hızlı art arda toplarsan kombo çarpanı büyür (x5'e kadar).
- 8 küre çekirdeğin etrafındaki halkayı doldurur → **NOVA**: ekrandaki tüm tehlikeleri patlatır.
- Bir tehlikeye kıl payı kaçarsan **YAKIN!** bonusu alırsın.
- Masaüstünde Space tuşu da çalışır.
- **Dil:** Türkçe / English. Menünün sağ üstündeki **TR | EN** seçicisiyle değiştirilir, seçim kaydedilir. İlk açılışta telefonun diline göre otomatik seçilir (Türkçe değilse İngilizce).

## Çalıştırma
Gereken: Node.js 18+.

```powershell
npm install
```

```powershell
npm run dev
```

Tarayıcıda `http://localhost:5173` adresini aç.

Diğer komutlar:

```powershell
npm run build
```

```powershell
npm run preview
```

`npm run build` önce `tsc --noEmit` ile tip kontrolü yapar, çıktıyı `dist/` klasörüne yazar (statik dosyalar; herhangi bir sunucuya/GitHub Pages'e kopyalanabilir).

## Telefonda test
1. Bilgisayar ve telefon **aynı Wi-Fi** ağında olmalı.
2. Geliştirme sunucusunu ağa açık başlat:

   ```powershell
   npm run dev -- --host
   ```

3. Terminalde `Network: http://192.168.x.x:5173/` gibi bir satır görünür. Telefonun tarayıcısında bu adresi aç.
   (Görmezsen bilgisayarın IP'sini `ipconfig` ile bulabilirsin → "IPv4 Address".)
4. Windows Güvenlik Duvarı izin isterse "Özel ağlar" için izin ver.
5. En iyi deneyim için menüdeki tam ekran butonunu kullan (Android). iPhone'da Safari → Paylaş → **Ana Ekrana Ekle** ile tam ekran uygulama gibi açılır.

## Proje yapısı
```
index.html              mobil viewport/meta, kaydırma-zoom engelleme
src/main.ts             Phaser oyun ayarları (720x1280, Scale.FIT + autoCenter)
src/config.ts           TÜM denge değerleri (hız, spawn süreleri, zorluk eğrisi, skor)
src/scenes/             Boot, Menu, Game, GameOver
src/objects/            Background (paralaks), Button / IconButton
src/audio/Sfx.ts        Web Audio ses efektleri + prosedürel müzik
src/i18n.ts             TR/EN metinleri (yeni dil = yeni bir anahtar)
src/utils/              localStorage (rekor, ses ayarı), mobil korumalar
GDD.md                  tasarım dokümanı, denge notları, varsayımlar
```

## Teknoloji
Phaser 3.90 · TypeScript · Vite
