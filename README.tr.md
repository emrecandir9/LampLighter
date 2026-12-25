# Lamplighter

**Tarayıcıda çalışan, hikâyeli bir uzay oyunu.** 2140'ta bir Güneş fırtınası Dünya'nın bütün ışıklarını söndürdü. Elli bir yıl sonra, çalışan son gemiyle Kapadokya'dan Güneş Sistemi'nin ucuna uçuyor ve uğradığın her dünyada yanan bir lamba bırakıyorsun.

[**Hemen oyna**](https://claude.ai/artifact/BSXCFctm1CJZJMozCRwMZk) · [English](README.md) · [Kaynaklar](CREDITS.md) · [Lisans](#lisans)

![Lamplighter açılış ekranı: kutup ışıklarıyla çevrili karanlık Dünya'nın üstünde fener biçimli gemi](docs/images/title.jpg)

Kurulum ve üyelik gerekmiyor. Türkçe ve İngilizce, ikisi de tamamen seslendirilmiş. En iyisi bilgisayar ve fare; telefonda dokunmatik düğmeler çıkıyor.

## Hikâye

Fırtına, Dünya'nın manyetik alanı zayıfken geldi. Elektrik şebekeleri çöktü, ozon tabakası yok oldu, kalanlar yeraltına indi. Kapadokya'daki eski yeraltı şehri Derinkuyu'da tek bir gemiyi ayakta tuttular: *Lantern*.

Kandilci sensin. Emre evden telsizle seninle konuşuyor. Ev saatlerce gecikmeli bir telsiz mesajı kadar uzaktayken de geminin bilgisayarı Wick sana eşlik ediyor. Mars'ta ikinci ve daha büyük bir fırtınanın geldiğini öğreniyorsun. Dünya, Güneş ile arasına konacak manyetik bir halkayla korunabilir ve yoldaki her dünyada bu halkanın bir parçası var.

## Yolculuk

On dokuz bölüm var ve her dünya senden yeni bir şey istiyor.

| | |
|---|---|
| ![Kutup ışıklarının arasından kalkış](docs/images/launch.jpg) **Dünya.** Gün batımında havalan, kutup ışıklarının arasından yüksel. | ![Ay'da güneş ışını altında keşif aracı](docs/images/moon.jpg) **Ay.** Aynaları çevirip hiç ışık görmemiş bir kratere güneşi getir. |
| ![Mars'ta mıknatısın çevresindeki yerleşimciler](docs/images/mars.jpg) **Mars.** Isı kalkanıyla in, toz fırtınasında lambalardan bir yol aç. | ![Geminin önünde Merkür](docs/images/mercury.jpg) **Merkür.** Gölgeden gölgeye sür, güneş ocağında metal dök. |
| ![Venüs bulutlarının üstünde balon](docs/images/venus.jpg) **Venüs.** Balonun altında bulutların içinden düşmüş bir şehre in. | ![Jüpiter bulutlarında rafineri](docs/images/jupiter.jpg) **Jüpiter.** Fırtınaların içinde asılı rafineriye kon, helyum-3 damıt. |
| ![Europa'nın buzunun altında ışıldayan canlılar](docs/images/europa.jpg) **Europa.** Buzun altına dal; orada bir şey lambana cevap veriyor. | ![Satürn halkalarının içinde uçuş](docs/images/saturn.jpg) **Satürn.** Halkaların içinde uçup temiz buz topla. |
| ![Titan göllerinin üstünde süzülüş](docs/images/titan.jpg) **Titan.** Metan göllerinin üstünden motorsuz süzülüp donmuş bir kütüphaneye var. | ![Miranda'daki uçurumdan düşüş](docs/images/miranda.jpg) **Miranda.** Güneş Sistemi'nin en yüksek uçurumundan düş. |
| ![Neptün'ün altında Triton'un azot gayzerleri](docs/images/triton.jpg) **Triton.** Neptün'ün altında azot gayzerlerinin içinden geç. | ![Gökadanın merkezindeki kara delik](docs/images/centre.jpg) **Ötesi.** Kalkanı kur, sonra bir sinyalin peşinden gökadanın merkezine git. |

## Kontroller

| Tuş | İşi |
|---|---|
| `W` `A` `S` `D` ya da yön tuşları | Hareket, yön, sürüş |
| `Boşluk` | Bulunduğun yere göre motor, lamba ya da zıplama |
| `Shift` | Aşağı, yavaşla |
| `E` | Kullan |
| Fare | Etrafına bak |
| `Tab` | Güneş Sistemi haritası |
| `Enter` | Sahneyi geç |
| `M` / `P` | Ses / duraklat |

"Kaybettin" ekranı yok. Kötü bir iniş seni birkaç saniye geriye alır. İlerlemen tarayıcında saklanır.

## Bilim

Oyun elinden geldiğince gerçek sayılara bağlı kalıyor:

- Gezegenler hikâyenin tarihinde nerede olacaksa orada duruyor, yıldızlar gerçek bir katalogdan geliyor.
- Yüzeylerde NASA ve USGS harita ve yükseklik verileri kullanılıyor. Yarıçaplar, eksen eğiklikleri ve yerçekimi gerçek değerlerinde.
- Gökyüzü, ışığın saçılmasından hesaplanıyor. Mars'ta gün batımı bu yüzden mavi.
- Dünya'dan gelen mesajlar o uzaklıkta ne kadar gecikecekse o kadar gecikiyor.
- Kara delik, diskin ve arkasındaki yıldızların ışığını büküyor.

Bazı yerlerde bilerek hile yapıyor. Yolculuk süreleri kısaltılmış, zemini görebilesin diye Ay'ın kutbunda Güneş olması gerekenden yüksekte ve ışık demetleri boşlukta hafifçe görünüyor. Wick bu sonuncusundan şikâyetçi.

## Bilgisayarında çalıştır

[Node.js](https://nodejs.org) 22 ya da daha yenisi ve WebGL 2 destekli bir tarayıcı gerekiyor.

```bash
git clone https://github.com/emrecandir9/LampLighter.git
cd LampLighter
npm install
npm run dev
```

Sonra <http://localhost:5179> adresini aç. Sayfa her yenilemede yeniden derlenir.

| Komut | İşi |
|---|---|
| `npm run build` | Siteyi `lamplighter/dist/` klasörüne derler |
| `npm test` | Replikleri, sesleri, müzikleri ve gezegen konumlarını denetler (FFmpeg'in `ffprobe` aracı gerekir) |
| `node lamplighter/tools/play.mjs bot` | Bir bot bütün bölümleri çizim yapmadan sonuna kadar oynar (`npx playwright install chromium` gerekir) |

`lamplighter/dist/` yalnızca durağan dosyalardan oluşur, herhangi bir web sunucusunda yayınlanabilir.

## Nasıl yapıldı

JavaScript ve [three.js](https://threejs.org) ile yazıldı, esbuild ile paketleniyor. Oyun motoru ya da çatı kullanılmadı. Arazi, gemiler, makineler, gökyüzü ve efektlerin çoğu kodla üretiliyor. Müzikleri bir Python betiği besteleyip seslendiriyor. Klasör yapısı [İngilizce README](README.md#how-it-is-built) içinde.

Sesler yapaydır ve gerçek bir kişiyi taklit etmez.

## Lisans

© 2026 Emre Çandır. Kod ve özgün içerik [CC BY-NC 4.0](LICENSE) lisanslıdır: kaynak göstererek kullanabilir ve değiştirebilirsin, ama ticari amaçla kullanamazsın. Ticari kullanım için önce izin iste.

Haritalar, yıldız kataloğu, karakter modelleri, yazı tipi ve kütüphaneler sahiplerine aittir ve kendi lisanslarıyla kalır. Hepsi [CREDITS.md](CREDITS.md) içinde.
