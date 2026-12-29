# Istakoz 3D modeli (siteye eklendi, 8 Aralık 2026)

Siteye yalnızca ıstakoz modeli girdi (zemin, ışık sahnesi ve render görselleri yok). Dört yerde kullanılıyor:

| Nerede | Ne yapıyor | Ayar yeri (`js/lobster3d.js`) |
|---|---|---|
| Açılış, "Istakozu tanı" | Yedi numaralı nokta; seçince kamera o bölüme yaklaşır | `PARTS`: ad, metin, konum, bakış açısı |
| İniş Çıkışlar, grafiğin yanı | Yalnızca sağ kıskaç görünür; ucunda tuttuğu etiket seçili yılın fiyatını gösterir | bölüm 2 (`main.js` `lobster:price` olayını gönderir) |
| "Sofradaki kırmızı" | `#heatRange` ile leke leke kızarır | bölüm 3 |
| Köşe (Bolluk'tan Kaynaklar'a) | Gravür, iki renk baskı, altın, gazete tramı, gerçek hal | `ERAS` ve `FILTER`. `×` ile kapatılır |

Köşedeki ıstakoz, ekranda başka bir 3D kutu varken gizlenir.

## Dosyalar
- `model/istakoz.js`, `model/istakoz-pismis.js`: sayfanın kullandığı gömülü modeller (çift tıklayınca da çalışsın diye)
- `model/*.glb`: aynı modellerin 3D dosya hali
- Canlı ve pişmiş modelin geometrisi aynı olmalı (köşe sırası dahil); renkler bu sayede karıştırılıyor
- Yaklaşık 144 bin üçgen, rig ve animasyon yok
- Kaynak Blender dosyaları: Masaüstü `istakoz_3d/` (`web_export.py` GLB üretir). Site yedekleri: `site_yedek/` (3D'den önce), `site_yedek_2/` (yalnızca kızarma varken)

## Ekibin kararı gereken
- Sayfadaki "yapay zekâ ile üretildi" notları ekibin isteğiyle kaldırıldı. Model, Claude'un yazdığı bir Blender betiğiyle üretildi; Yapay Zekâ Kullanım Beyanı'nda bu belirtilmeli.
- Model yapay zekâ ile üretildi. Proje brifi "Yapay zekâ tarafından üretilen görseller doğrudan kullanılmamalı" diyor; köşedeki gravür ve baskı görünümleri de aynı modelden türüyor. Teslimden önce Dr. Hande Aral Uluk'tan onay alın ve Yapay Zekâ Kullanım Beyanı'na yazın.
- Anatomi metinleri Herrick (1911) ve UMaine Lobster Institute ile karşılaştırıldı (15 Aralık 2026).
