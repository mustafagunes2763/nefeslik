# Nefeslik

Tarayıcıda çalışan, Türkçe, birinci şahıs bir korku oyunu. Three.js ile yazıldı.

14 Ocak 1994, tipi var. Otuz üç yıldır kapalı Karaçam Sanatoryumu'na annenin dosyasını bulmaya giriyorsun. İçeride biri var. Yalnızca nefes alıyor, hiç vermiyor.

## Çalıştırma

Derleme adımı yok. Dosyalar bir web sunucusundan açılmalı, `index.html`'e çift tıklamak yetmez:

```
python3 -m http.server 8000
```

Sonra tarayıcıda `http://localhost:8000` adresine git. WebGL 2 destekleyen güncel bir tarayıcı gerekir.

## Kontroller

| Tuş | İş |
| --- | --- |
| W A S D, fare | Yürü, bak |
| Shift | Koş (nefesi tüketir) |
| Boşluk | Nefesini tut |
| E | Kullan (vanalarda basılı tut) |
| F | Fener |
| Q ya da sağ tık | Kuvars lambası |
| C | Eğil |
| J | Defter |
| Esc | Duraklat |

Telefonda dokunmatik kontroller kendiliğinden çıkar.

## Dosyalar

| Yer | İçerik |
| --- | --- |
| `js/level.js`, `js/props.js`, `js/build.js` | Bina, eşyalar, geometri |
| `js/render.js`, `js/shaders.js`, `js/textures.js` | Görüntü motoru, gölgelendiriciler, dokular |
| `js/game.js`, `js/text.js` | Oyun akışı ve bütün metinler |
| `js/creature.js`, `js/world.js` | Leyla'nın davranışı, çarpışma, yol bulma |
| `js/audio.js` | Anlık üretilen sesler |
| `data/` | Önceden hesaplanmış ışık ve yontulmuş modeller |
| `araclar/` | `data/` klasörünü üreten araçlar |

## Işığı yeniden hesaplama

`level.js`, `props.js` ya da `build.js` içinde geometri değişirse `data/` içindeki ışık verisi eskir ve yeniden üretilmelidir. Node, gcc ve Python (numpy, opencv) gerekir:

```
cd araclar
mkdir -p out
gcc -O3 -march=native -ffast-math -o bake bake.c -lm -lpthread
node export.mjs 2048
./bake 48 40
python3 pack.py
```

Leyla'nın modeli `node sculpt.mjs` ile üretilir.

## Üçüncü taraf

[Three.js](https://threejs.org) r170, MIT lisansı (`js/three.LICENSE.txt`).
