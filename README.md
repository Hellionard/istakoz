# Bir Zamanlar Sıradandı: web sitesi

Istakozun değer dönüşümünü anlatan etkileşimli site.
Ekip: Alp Eren ALÇIN (web) · İkrime Sultan MACİT (illüstrasyon)

## Açmak
`index.html` dosyasına çift tıklayın; tarayıcıda açılır. Kurulum gerekmez.

## Klasörler
| Dosya | Ne işe yarar? |
|---|---|
| `index.html` | Sayfanın bütün metni ve bölümleri (01–07) |
| `css/style.css` | Görsel dil. Ana renkler ve fontlar en üstteki `:root` değişkenlerinde, dönem paletleri hemen altında |
| `js/main.js` | Etkileşimler: zaman çizelgesi, fiyat grafiği, efsane kartları, karşılaştırma, ses |
| `js/sketches.js` | p5.js sahneleri: her bölümün imlece/dokunuşa tepki veren arka planı, açılış denizi, 1880 avının dağılımı, tabak-pound fiyat çubukları, alım gücü, renk kimyası. p5.js 1.11.1 internetten (cdnjs) gelir; gelmezse sayfa çizimsiz çalışır |
| `js/lobster3d.js` | 3D ıstakozun dört kullanımı: açılışta tıklanabilir anatomi, fiyat grafiğinin yanında fiyat etiketini tutan kıskaç, "Sofradaki kırmızı" kutusunda kızarma, köşede dönemlere göre görünüm değiştiren ıstakoz. three.js internetten (esm.sh) gelir; gelmezse 3D kutular gizlenir |
| `model/` | 3D ıstakoz modeli (yapay zekâ ile üretildi): canlı ve pişmiş `.glb` ile sayfanın kullandığı gömülü `.js` halleri |
| `audio/` | Ses kayıtları buraya (`02-bolluk.mp3` … `06-deger.mp3`) |
| `img/` | İkrime'nin illüstrasyonları: açılış ıstakozları, kıyı yaşamı, iki konserve etiketi, restoran tabağı |

## Durum (15 Aralık 2026)
- Çalışıyor: döneme göre renk değiştiren zaman çizelgesi, "Sıradaki bölüm" düğmesi, giriş animasyonları ve sayaçlar, animasyonlu fiyat grafiği (yıl gezgini ve oynatma), damga ve skorlu "Efsane mi, gerçek mi?" kartları, sürükle-karşılaştır, ses düğmeleri, 3D anatomi, terazi ve sepet sahneleri.
- Görsel dil: her dönemin kendi paleti ve başlık fontu var. 15 Aralık'ta eklenenler (`css/style.css` 16. bölüm): bölüm arkasında soluk dönem yazısı, dönemler arası sınır çizgileri, iki sütunlu kaynakça, dar ekranda metni örtmeyen köşe ıstakozu ve "Sıradaki" düğmesi.
- İllüstrasyonlar 26 Aralık 2026'da yerleştirildi (`css/style.css` 17. bölüm). Sesler ElevenLabs (Eleven v4, Türkçe kütüphane sesleri) ile üretildi; her bölüme kendi dönemine uygun bir okuma tarzı ve ffmpeg ile dönem efekti verildi (aşağıda "Seslendirme"). Okunan metinler `audio/metinler/` içinde; ekip kendi sesini aynı dosya adlarıyla koyabilir.

## Metin derinleştirme (15 Aralık 2026)
- Bölüm metinleri birincil kaynaklardan genişletildi: Cobb (1899) konserve tarihi, boyların küçülmesi, 1879–1895 yasaları ve 1845 fiyatı; Herrick (1911) 1740 Boston fiyatı, Cape Cod'un tükenmesi, dört aşama ve 1890–1905 av/değer rakamları, 1903 et oranı; 1943 bülteninin "tanesi bir peni" karşılaştırması.
- Konserve bölümüne "1911'de bir bilim insanının uyarısı", değer bölümüne "Sonuç: ıstakoz neden lükse dönüştü?" kutusu eklendi (belirsizlikler açıkça yazıldı).
- `audio/metinler/` yeni metne göre güncellendi; ses kayıtları bu metinlerden üretildi.

## Kaynak denetimi (15 Aralık 2026)
- Sitedeki her iddia kaynağıyla karşılaştırıldı. Desteklenmeyenler düzeltildi: Bradford'un "özür dilemesi" (metinde yok), turistlerin "demiryolu ve buharlı gemiyle" gelmesi, 1943 savaş kartı (bültene göre yeniden yazıldı), NYPL menüsündeki 1 dolarlık yemek (sayfa artık açılmıyor; yerine Herrick 1911'deki lokanta fiyatı).
- Kaynakçadan çıkanlar: Ravnikar (2023) tezi (PDF indirilemedi) ve NYPL "What's on the Menu?" (ilgili sayfalar 404).
- Eklenenler: Herrick (1911), Bradford (Gutenberg), Whitaker (2008), Gibbons (2011), Island Institute (2025), UMaine Lobster Institute, Maine Memory Network.
- Anatomi notları Herrick (1911) ve UMaine Lobster Institute ile karşılaştırıldı; yumurtalık (mercan) notu gıda güvenliği uyarısına göre yumuşatıldı.

## İllüstrasyonu değiştirmek
Aynı dosya adıyla `img/` klasörüne yeni çizimi koymak yeterli; boyut farklıysa `index.html` içindeki `width`/`height` değerleri de güncellenir.

| Dosya | Yeri |
|---|---|
| `istakoz-canli-pismis.webp` | Açılış |
| `kiyi-yasami.webp` | Bolluk Kıyısı (zemini saydam, kâğıt tonunda) |
| `etiket-star-brand.webp` | Konserve ve Raylar |
| `etiket-red-jacket.webp`, `luks-tabak.webp` | Değeri Ne Belirler?, sürükle-karşılaştır |

## Yayınlamak (GitHub Pages)
1. GitHub'da yeni, herkese açık bir depo açın ve bu klasördeki dosyaları yükleyin.
2. Settings → Pages → Branch: `main`, klasör: `/ (root)` → Save.
3. Birkaç dakika sonra site bağlantısı Pages sayfasında görünür.

## Seslendirme
Her bölüm, anlattığı dönemin ses teknolojisini andırıyor. Sesler ElevenLabs'te (Eleven v4) yapay zekâyla üretildi; efektler bilgisayarda ffmpeg ile eklendi.

| Dosya | Dönem | Ses (ElevenLabs) | Okuma tarzı | Efekt |
|---|---|---|---|---|
| `02-bolluk.mp3` | 1600–1800'ler, ses kaydı yok | Fatih Çetinkaya – Storyteller | Eski günlük okuyan sakin vakanüvis | Hafif oda yankısı |
| `03-konserve.mp3` | 1840–1900, fonograf silindiri (1877) | Muhammer Arabacı | Tane tane konuşan hatip | Dar bant (280–2800 Hz), hışırtı, hafif dalgalanma |
| `04-luks.mp3` | 1899–1919, gramofon plağı | Yolcu | Enerjik kabare sunucusu | Plak çıtırtısı, 4,2 kHz üstü kesik |
| `05-inis-cikis.mp3` | 1920 sonrası, AM radyo | Murat – Radio host | 1940'lar radyo spikeri | 150–5000 Hz bant, sıkıştırma, hafif parazit |
| `06-deger.mp3` | Bugün | Gamze – Warm Turkish Narrator | Doğal belgesel anlatıcısı | Yalnız temizleme ve ses seviyesi |

AM radyonun yaklaşık 5 kHz'de kesilmesi ve dönemin abartılı net spiker diksiyonu için: Wikipedia "AM broadcasting"; Poindexter, *Golden Throats and Silver Tongues* (1978).

## Yapay zekâ desteği
Araştırma, metin taslakları, sayfa düzeni, kodlama ve ses işlemede Claude'dan (Anthropic) destek alınmıştır. Seslendirme ElevenLabs yapay zekâ sesleriyle yapılmıştır. İllüstrasyonlar, konu ve son kararlar ekibe aittir. Ayrıntılar Yapay Zekâ Kullanım Beyanı'nda.
