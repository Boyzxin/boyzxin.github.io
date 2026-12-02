# boyzxin — Çok Oyunlu Modern Web Platformu

Karanlık tema (dark mode), neon vurgular ve tamamen modüler HTML5 Canvas / JavaScript oyun motorlarıyla geliştirilmiş Türkçe çok oyunlu web platformu. Hem masaüstü hem de mobil cihazlara %100 uyumludur.

## Özellikler
- **3 Sekmeli Sabit Üst Menü:** `Ana Sayfa`, `Oyunlar`, `İletişim` (Varsayılan açılış: `Ana Sayfa`)
- **10 Tam Oynanabilir Modüler Oyun (`js/games/`):**
  1. 🎯 **Nişan & Refleks Testi** (`aim-trainer.js`)
  2. 🐍 **Yılan Oyunu** (`snake.js`)
  3. 🏃 **Sonsuz Koşu: Engellerden Kaçış** (`endless-runner.js`)
  4. 🏎️ **Araba Yarışı: Trafikten Kaçış** (`car-racing.js`)
  5. 🧱 **Tuğla Kırma** (`breakout.js`)
  6. 🔢 **2048 Bulmaca** (`game-2048.js`)
  7. 🃏 **Hafıza Kartları** (`memory-match.js`)
  8. ❌ **XOX — Yapay Zekaya Karşı** (`tic-tac-toe.js`)
  9. ⚡ **Refleks Tıklama & Hız Testi** (`reflex-click.js`)
  10. 🚀 **Uzay Savunması** (`space-shooter.js`)
- **Kategori Filtreleme & Anlık Arama:** `Tümü`, `Aksiyon`, `Refleks`, `Bulmaca`, `Klasik`
- **Otomatik En Yüksek Skor (`localStorage`):** Her oyun için ayrı rekor kaydı
- **Tam Ekran Destekli Oyun Arenası:** Yeniden başlatma, tam ekran ve oyunlara dönüş kontrolleri

## Yeni Oyun Ekleme
`js/games/` klasörüne yeni bir `.js` dosyası ekleyip `(window.BoyzxinGames = window.BoyzxinGames || []).push({ ... })` yapısıyla kaydedin ve `index.html` içine `<script defer src="js/games/yeni-oyun.js"></script>` satırını ekleyin.
