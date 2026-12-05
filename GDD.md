# HALO DRIFT — Oyun Tasarım Dokümanı

## 0. Fikir havuzu (Aşama 1)

| # | Fikir | Özet | Core mechanic | Kontrol | Neden bağımlılık yapar | Eğlence | Özgünlük | Yapılabilirlik | Toplam |
|---|---|---|---|---|---|---|---|---|---|
| 1 | **Halo Drift** | Bir çekirdeğin etrafında sürekli dönen ışık topunu, basılı tutarak dış yörüngeye, bırakarak iç yörüngeye kaydır; engel yaylarından ve kırmızı kırıklardan kaç, altın küreleri topla. | Açısal hız sabit, yalnızca **yarıçapı** kontrol ediyorsun. | Basılı tut / bırak | “Bir tur daha” ritmi, kombo zinciri, 8 kürede patlayan NOVA ödülü, ıskalayınca “yakındı!” hissi | 9 | 8 | 9 | **26** |
| 2 | Paint Drop | Düşen boya damlasını kaydırarak doğru renkli havuza yönlendir; yanlış havuzda renkler karışır ve yeni hedef doğar. | Renk karıştırma + yönlendirme | Sola/sağa kaydır | Renk bulmacası + refleks | 7 | 7 | 7 | 21 |
| 3 | Stack Bloom | Sallanan yaprağı doğru anda bırakıp çiçeği yukarı doğru büyüt; yapraklar açılıp kapandığı için ritim değişir. | Zamanlama ile istifleme | Dokun | Yükseklik rekoru | 7 | 5 | 9 | 21 |
| 4 | Echo Jump | Zıpla; 3 saniye önceki hareketini taklit eden “yankı” hayaletine çarpma. | Kendi geçmişinden kaçmak | Dokun | Kendi hatanla yarışmak | 8 | 9 | 6 | 23 |
| 5 | Magnet Tide | Basılı tutunca mıknatıs metal parçaları çeker; mayınları da çeker, kutup periyodik olarak tersler. | Çekim alanı yönetimi | Basılı tut | Risk/ödül | 7 | 7 | 7 | 21 |

**Seçilen: Halo Drift (26/30).** Tek parmakla oynanıyor, 30–90 saniyelik el süresine doğal olarak oturuyor, tamamen prosedürel grafikle güzel görünebilir (neon/glow), “orbit” türünün bilinen oyunlarından farkı: yön ya da zıplama yok — sadece **yarıçap analog olarak kontrol ediliyor** ve tehlikeler iki ayrı kaynaktan (yörüngeye yerleşen yaylar + dışarıdan içeri uçan kırıklar) geliyor.

---

## 1. Ad ve pitch
**HALO DRIFT** — *“Çekirdeğin etrafında dön, parmağınla nefes al: bas ve dışa süzül, bırak ve içe dön.”*

## 2. Core loop
- Oyuncunun topu çekirdeğin etrafında **sabit açısal hızla** saat yönünde döner (durmaz).
- Her saniye oyuncu tek karar verir: **içte mi kalayım, dışta mı?**
- Yörünge üzerinde **iç** ya da **dış** şeritte duran neon **yaylar** belirir (önce yanıp sönen çerçeve = uyarı, sonra katılaşır). Yaklaşan yayın olmadığı şeride geç.
- 11. saniyeden itibaren ekran kenarından çekirdeğe doğru **kırmızı kırıklar** uçar; kırığın senin açına geldiği anda farklı yarıçapta ol.
- **Altın küreler** iç / orta / dış yarıçapa düşer. Toplamak puan + kombo; orta yarıçaptakiler ancak geçiş anında alınır (risk/ödül).
- Zincir halinde topladıkça çarpan büyür (x5’e kadar). 8 küre = **NOVA**: tüm tehlikeleri temizleyen şok dalgası.
- Neden devam ediyor: kombo zinciri kopmasın, NOVA’yı doldur, bir önceki rekoru geç.

## 3. Kontroller
- Ekranın **herhangi bir yerine basılı tut** → top dış yarıçapa (300 px) doğru yumuşak ama hızlı süzülür.
- **Bırak** → iç yarıçapa (172 px) döner.
- Geçiş ~0,2 sn sürer; kısa dokunuşla orta yarıçapa “uğrayıp” dönebilirsin.
- Çoklu dokunuş: herhangi bir parmak basılıysa “basılı” sayılır. Masaüstünde Space / fare de çalışır.
- Ekrandaki butonlar (ses) dokunuş girdisini tüketir, oyunu etkilemez.

## 4. Kazanma / kaybetme
- Sonsuz skor oyunu. **Bir yaya veya kırığa çarpınca biter.**
- Hedef: en yüksek skor. Ortalama el süresi 30–90 sn.

## 5. Zorluk eğrisi
- `level(t)`: ilk 6 sn = 0 (ısınma), sonra 60 sn boyunca 0→1’e yükselir; 66. saniyeden sonra yavaşça 1.35’e kadar “overdrive”.
- Zamanla artanlar: dönüş hızı (1.75 → 2.9 rad/s), yay sıklığı (1.9 sn → 0.95 sn), yay genişliği, uyarı süresinin kısalması (1.45 → 0.9 sn), kırık sıklığı ve hızı.
- 11. sn: kırıklar başlar. ~28. sn: yaylar oyuncuya ters yönde **yavaşça dönmeye** başlar (kapanma hızı artar). 40. sn: çift kırık dalgaları.
- Adalet kuralları (kodda zorunlu): karşı şeritlerdeki iki yay arasında her zaman geçişe yetecek açısal boşluk bırakılır; bir kırık, yörüngeyi bir yay tarafından kapatılmış bir açıdan geçemez; uyarısız hiçbir tehlike çarpışmaz.

## 6. Skor
| Olay | Puan |
|---|---|
| Hayatta kalma | +1 / sn |
| Altın küre | 10 × çarpan |
| Yakın geçiş (“YAKIN!”) | 5 × çarpan |
| NOVA’nın yok ettiği her tehlike | 5 × çarpan |

- **Kombo:** iki küre arası ≤ 2.6 sn ise zincir devam eder. Çarpan = 1 + ⌊zincir / 3⌋, en fazla x5. Süre dolarsa zincir sıfırlanır (üstte süre çubuğu).
- **NOVA:** 8 küre toplayınca otomatik tetiklenir, sayaç sıfırlanır.

## 7. Ekranlar
1. **Boot** — prosedürel dokular üretilir.
2. **Ana menü** — logo, canlı demo yörüngesi, “DOKUN VE BAŞLA”, nasıl oynanır, en iyi skor, ses ve tam ekran butonları.
3. **Oyun** — skor (zıplayan), en iyi, kombo çubuğu, çekirdek etrafında NOVA halkası, ses butonu, ilk saniyelerde kontrol ipucu.
4. **Game Over** — sayarak artan skor, en iyi / YENİ REKOR kutlaması, istatistikler (süre, küre, en uzun kombo), TEKRAR OYNA, MENÜ.

## 8. Görsel stil
- **Palet:** gece laciverti `#0B1030` → mor `#1C0F3A` (arka plan gradyanı), oyuncu camgöbeği `#3EF2FF`, tehlike neon pembe-kırmızı `#FF3D7F`, ödül altın `#FFD23F`, çekirdek menekşe `#8A5CFF`, metin `#F4F6FF`.
- **Şekil dili:** daireler ve yaylar (güvenli/oyuncu), sivri eşkenar dörtgenler (tehlike). Her şey additive glow ile parlar.
- **Arka plan:** iki katmanlı kayan yıldız alanı (paralaks) + yavaşça dönen/süzülen büyük, soluk geometrik çerçeveler.

## 9. Ses efektleri (Web Audio ile sentez)
- Buton tıklaması, oyuna başlama
- Bas / bırak “whoosh” (çok kısık, filtrelenmiş gürültü)
- Küre toplama (zincirde pentatonik olarak yükselen nota)
- Çarpan artışı
- Yakın geçiş “tik”
- NOVA (süpürme + akor)
- Kırığın çekirdeğe çarpması (yumuşak gümleme)
- Ölüm (gürültü patlaması + düşen ton)
- Yeni rekor arpeji
- Arka planda prosedürel, zorlukla yoğunlaşan hafif bir ritim (kick/bas → hi-hat → arpej)

## 10. Görev listesi
- [x] Fikir havuzu ve seçim
- [x] GDD
- [x] Vite + TypeScript + Phaser 3 kurulumu, `index.html` mobil ayarları
- [x] `config.ts` (tüm denge değerleri)
- [x] Boot: prosedürel dokular (glow, nokta)
- [x] Arka plan (gradyan, paralaks yıldızlar, süzülen şekiller)
- [x] Oyuncu hareketi (açısal + basılı tut/bırak yarıçap)
- [x] Yaylar: spawn, uyarı, çarpışma, adalet kontrolü
- [x] Kırıklar: uyarı, uçuş, çarpışma, çekirdeğe çarpma
- [x] Küreler, kombo, çarpan
- [x] NOVA
- [x] Ölüm, Game Over sahnesi, en iyi skor (localStorage)
- [x] Ana menü
- [x] Ses motoru + müzik + ses aç/kapa (localStorage)
- [x] Cila: sarsıntı, partikül, hit-stop, fade, skor zıplaması, rekor kutlaması, buton tween’leri
- [x] Tam ekran desteği
- [x] Test: tsc, build, konsol, 360×640 ve 430×932
- [x] Denge ayarı
- [x] README
- [x] Dil seçeneği (TR / EN), `src/i18n.ts`

---

## 11. Denge notları
Test yöntemi: Geliştirme sürümünde tarayıcıya, oyundaki hareket modelinin birebir kopyasıyla 0,8 sn ileriye bakan bir "mükemmel oyuncu" botu enjekte edildi ve oyun 4x hızda koşturuldu. Amaç: bot ölüyorsa oyunda **kaçınılmaz (haksız) ölüm** var demektir.

- **Adalet:** Bot maksimum zorlukta (level 1.35, ~200 sn) ölmeden oynadı → yay/yay ve yay/kırık çakışma kuralları kaçınılmaz durum üretmiyor. Bu kurallar bu yüzden `config.ts`'te açıkça duruyor (`minGapTime`, `minGapExtra`, `arcClearance`).
- **İlk 10 saniye:** Dönüş 1.75 rad/s (bir tur ≈ 3.6 sn), yay her ~1.9 sn, uyarıdan çarpışmaya 1.45 sn, kırık yok. Rahat.
- **Değişiklik — ilk yay güvenli şeride:** Hiç dokunmayan yeni oyuncu ilk testte 2.6 sn'de ölüyordu (ilk yay %65 ihtimalle oyuncunun kendi şeridine düşüyordu). Oyun ne olduğunu anlamadan bitiyordu. `safeIntroArcs: 1` eklendi: ilk yay her zaman diğer şeride çıkar, oyuncu "kırmızı = tehlike"yi güvenle görür; `firstSpawn` 1.1 → 1.3 sn yapıldı.
- **60. saniye:** level ≈ 0.9 → dönüş ≈ 2.8 rad/s (tur ≈ 2.2 sn), yay her ~1 sn ve ters yönde dönüyor (kapanma hızı ≈ 3.2 rad/s), kırık her ~1.3 sn, uyarı süresi ~0.95 sn. Bot için sorun değil ama insan için planlama + refleks gerektiriyor; ortalama ellerin 30–90 sn'de bitmesi bekleniyor.
- **Bağışlayıcı hitbox:** Oyuncunun çarpışma yarıçapı çizilenin %72'si, kırığınki %80'i. "Değmedi ki!" hissini önlemek için.
- **Yakın geçiş eşiği 24 px:** Güvenli şeritte yay yanından geçmek bonus vermiyor (aradaki boşluk ~54 px); sadece son anda şerit değiştirince veriliyor — yani risk alınca ödül.
- **Orta yarıçap küreleri (%20):** Ancak geçiş sırasında alınabiliyor; ustalık hedefi.

## 12. Varsayımlar (sormadan verilen kararlar)
- Oyun adı **Halo Drift**; arayüz **Türkçe ve İngilizce**. Varsayılan dil tarayıcı/telefon dilinden seçilir (`tr*` → Türkçe, diğerleri → İngilizce), menüdeki TR | EN seçicisiyle değiştirilip localStorage'da saklanır. Oyun adı iki dilde de aynı kalır.
- Açısal hız sabit tutuldu (yarıçaptan bağımsız) — zamanlamayı öngörülebilir kılmak için.
- Sabit "kazanma" yok; sonsuz skor oyunu. Zorluk 66. saniyeden sonra yavaşça artmaya devam ediyor ve 1.35'te sabitleniyor.
- Hayatta kalma da puan veriyor (+1/sn) ki sadece kaçan oyuncu da ilerleme görsün.
- Çok kısık bir prosedürel müzik eklendi (zorlukla katman kazanıyor); ses butonu müzik + efektlerin hepsini kapatır.
- Duraklatma butonu yok: el süresi kısa; sekme/uygulama arka plana geçince Phaser oyunu, kod da sesi otomatik duraklatıyor ve basılı parmaklar sıfırlanıyor.
- Scale.FIT kullanıldı; uzun telefonlarda (ör. 430×932) üst/alt boşluk oluşuyor, bu boşluklar sayfa arka planı oyunun gradyanıyla aynı renkte olduğu için görünmüyor.
- Fontlar sistem fontu (harici font dosyası yok), Türkçe karakterler sorunsuz.
- Tam ekran butonu yalnızca tarayıcı destekliyorsa görünür (iPhone Safari desteklemez → "Ana Ekrana Ekle" önerildi).
- Game Over butonları, ölüm anındaki dokunuşla yanlışlıkla basılmasın diye 0.65 sn gecikmeyle aktif oluyor.
- Geliştirme modunda test için `window.__game` erişimi açık; production build'de yok.
