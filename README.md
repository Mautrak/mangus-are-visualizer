# Mangus Cartographica

Mangus'un Türkçe `.are` dosyalarını gezmek ve düzenlemek için yerel bir harita editörü. UzakDiyarlar ARE Visualizer projesinin devamıdır. Oyun verileri [Mangus deposunda](https://github.com/Mautrak/mangus) bulunur.

## Vercel sürümü

Vercel, `npm run build:hosted` ile arayüzü ve herkese açık Mangus alanlarının sabit bir sürümünü yayımlar. Harita ve arama doğrudan tarayıcıda çalışır. **Kaydet** bu cihazdaki tarayıcı profiline yazar. Düzenlediğiniz alanı başka bir yere taşımak için **İndir** düğmesini kullanın.

## Çalıştırma

Node.js 22 veya üzeri ve npm gerekir. İki depoyu aynı dizine klonladığınızda editör `../mangus/area` klasörünü bulur.

```sh
git clone https://github.com/Mautrak/mangus.git
git clone https://github.com/Mautrak/mangus-are-visualizer.git
cd mangus-are-visualizer
npm ci
npm run build
npm start
```

Tarayıcıda [editörü açın](http://127.0.0.1:3001). Başka bir alan klasörüyle çalışmak için üst çubukta **Dizini Aç** düğmesini kullanın veya `npm start -- --dir "/oyun/area"` komutuyla başlayın. Geliştirme sırasında `npm run dev` arayüzü ve API'yi birlikte başlatır. [Geliştirme arayüzünü açın](http://localhost:5173).

## Haritada gezinme

- **Oda çevresi** seçili odayı ve doğrudan çıkışlarını gösterir. Komşu odaya tıklayarak yürüyün. Yukarı ve aşağı çıkışlar ayrı yüksekliklerde, başka bir bölgeye giden geçitler mavi görünür.
- **Bölge planı** tüm odaları gösterir. Oda arayabilir, kat seçebilir, yakınlaştırabilir veya düğümleri sürükleyerek görünümü düzenleyebilirsiniz.
- **Katmanlı 3B** aynı ağı eğik açıdan gösterir. **Döndür** ile bakış açısını çeyrek tur değiştirin. Kat yükseklikleri odalar arasındaki çıkışlardan hesaplanır.
- **Diyarda Ara** (`⌘K` veya `Ctrl+K`) dizindeki odaları, yaratıkları, eşyaları ve yardım başlıklarını bulur. Bir sonuç seçtiğinizde ilgili kayıt açılır.

## Düzenleme ve kayıt

Oda açıklamalarını, çıkışları, yaratıkları, eşyaları, resetleri, dükkânları, özel işlevleri, program atamalarını, yardım metinlerini ve sosyal komutları ilgili sekmelerden düzenleyebilirsiniz. **Denetim / Diff / Ham** sekmesinde eksik hedefleri inceleyebilir, değişiklikleri karşılaştırabilir veya ham metni düzenleyebilirsiniz. Ham metin üzerinde çalışırken önce **Ham Metni Uygula**, ardından **Kaydet** düğmesine basın.

**Kaydet** açık dizindeki dosyaya yazar. **İndir** tarayıcıdan bir kopya verir. **Yükle** başka bir dosyayı çalışma alanına alır. Dosya dışarıdan değişirse editör kaydı durdurur ve düzenlemenizi indirmenize izin verir. Yeni bir bölgenin oyunun açılışında yüklenmesi için adını Mangus'un `area.lst` dosyasına ekleyin.

## Doğrulama

```sh
npm test
npm run verify:are
```

İlk komut biçim ve kayıt davranışını geçici dosyalarla sınar. İkinci komut Mangus dizinindeki her dosyayı okur, değişiklik yapılmadığında metnin birebir korunduğunu ve bir oda düzenlemesinin tekrar okunabildiğini denetler. Başka bir veri kümesi için `npm run verify:are -- "/oyun/area"` kullanın.
