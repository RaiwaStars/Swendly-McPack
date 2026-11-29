# SWENDLY Studio — ZIP Import Fix

## Kurulum
1. Bu ZIP'i açıp içindeki `SWENDLY` klasörünü hosting projenin dosyalarıyla değiştir.
2. Panelin verdiği portu `SERVER_PORT` ortam değişkeninde tanımla.
3. Başlatma komutu: `npm start`
4. `npm install` komutunu çalıştır.

Sunucu `0.0.0.0` adresinde dinler. `/health` sağlık kontrolüdür.

## Bu sürümdeki düzeltmeler
- ZIP/MCPACK içindeki kök klasörü otomatik bulur; `resource_pack/`, üst klasörlü ZIP ve doğrudan pack arşivlerini destekler.
- `manifest.json` ve `textures/` klasörünü ayrı ayrı arar; yalnızca kökte `manifest.json` olmasını şart koşmaz.
- ZIP yollarındaki ters slash, üst dizin (`..`) ve mutlak yol girişlerini güvenlik için reddeder.
- Bozuk/yanlış ZIP için daha açıklayıcı hata verir.
- Dışa aktarırken paketin kök klasörünü kaldırır, orijinal dosyaları korur, değiştirilen PNG'leri doğru konuma koyar ve manifest'i koruyup eksikse üretir.
- Mojang sürüm listesi ve ZIP indirme işlemi tarayıcıdan doğrudan GitHub'a gitmez; aynı sunucu üzerinden proxy kullanır. Böylece tarayıcı CORS engeline takılmaz.
- ZIP motoru `jszip` bağımlılığıdır. `npm install` mutlaka çalıştırılmalıdır.

## Önemli
- Desteklenen içe aktarma: Minecraft Bedrock resource pack `.mcpack` veya `.zip`.
- ZIP'in içinde `textures/` klasörü ve PNG dosyaları bulunmalıdır. Sadece Java Edition mod paketi veya rastgele ZIP, Bedrock resource pack olarak açılamaz.
- Vanilla sürüm indirme, Mojang Bedrock Samples GitHub releases deposunun erişilebilir olmasına bağlıdır.
- UI düzeni SWENDLY yerleşim dosyasıdır; tüm Bedrock dahili UI JSON şemalarının birebir düzenleyicisi değildir.
