# Превью со звуком — отчёт (17.12.2026)

Пересобрано **37 из 66**. Файлы лежат в `snd-previews/files/<путь как на сайте>`.
Параметры: тот же размер, длительность, кадрирование и fps, что у текущих превью; H.264 yuv420p, crf 27, `-movflags +faststart`; звук AAC 96k стерео. Постеры .jpg не трогал. На сайт ничего не выкладывал.
Совпадение с оригиналом проверял по кадрам (покадровое сравнение + глазами), смещение и кроп подобраны так, чтобы картинка совпала с текущим превью.

## Пересобрано (37)

### previews/ar — 23 шт.
Оригиналы: `~/Desktop/studio-prototip/primery-originaly/NN-*.mp4` (у всех есть AAC). Параметры как в `enc-ar.sh` (кроп 86 %, длинная сторона 640, 24 fps).

| превью | оригинал |
|---|---|
| fashion | 19-fashion-sobaki.mp4 |
| football | 01-futbolisty.mp4 |
| penalty | 02-penalti.mp4 |
| doctor | 03-doch-doktor.mp4 |
| copydad | 04-kopiya-papy.mp4 |
| makeup | 05-papa-makiyazh.mp4 |
| fish | 06-ryba-v-vanne.mp4 |
| love90 | 07-love-story-90.mp4 |
| friends90 | 08-druzya-sneg.mp4 |
| homeland | 09-puteshestvie-kg.mp4 |
| warrior | 10-voin-lev.mp4 |
| witchhunt | 11-vedma-ohotnik.mp4 |
| fantasy | 12-fentezi-final.mp4 |
| witch | 13-trailer-vedma.mp4 |
| evil | 14-drevnee-zlo.mp4 |
| puppets | 15-kukly.mp4 |
| seatbelt | 16-remen.mp4 |
| retro | 17-2000e.mp4 |
| mystic | 18-nimby.mp4 |
| ghost | 20-prizrak.mp4 |
| legend | 21-legenda-bakunawa.mp4 |
| slowdance | 22-tanec.mp4 |
| boxing | 23-boks.mp4 |

### studio/tpl — 14 шт.
| превью | оригинал | старт, с |
|---|---|---|
| brothers-1 | ~/Desktop/studio-primery/dr/brothers-ref.mp4 | 0.29 |
| court-1 | ~/Desktop/studio-primery/dr/src/court.mp4 (= ~/Downloads/dreamina-2026-11-07-9053-…) | 5.02 |
| roof-1 | ~/Downloads/dreamina-2026-11-21-1937-STYLE_ Arcane… (= dr/src/roof.mp4) | 4.64 |
| witchwolf-1 | ~/Downloads/dreamina-2026-09-07-2446-@Image1… (= dr/src/witchwolf.mp4) | 1.64 |
| creepydoll-1 | ~/Desktop/studio-primery/dr/src/creepydoll.mp4 | 6.19 |
| butterflies-1 | studio-primery/hf/src/35_hf_08633375….mp4 | 1.35 |
| bwduo-1 | hf/src/39_hf_ee32ad30….mp4 (звук тихий) | 0.83 |
| familybrand-1 | hf/src/13_hf_10c6d48c….mp4 | 7.5 |
| lookbook-1 | hf/src/02_hf_ebb49ea2….mp4 | 4.0 |
| lookbook-4 | hf/src/05_hf_30d66bc3….mp4 | 1.0 |
| lookbook-5 | hf/src/06_hf_bddb80b6….mp4 | 0.5 |
| lookbook-7 | hf/src/08_hf_5525f7b8….mp4 | 1.0 |
| supercar-4 | hf/src/15_hf_00d5ec96….mp4 (звук тихий) | 0.33 |
| supercar-5 | hf/src/16_hf_8b82d1bf….mp4 (звук тихий) | 0.0 |

Для court/roof/witchwolf взят оригинальный звук ролика. В `studio-primery/dr/tr/` есть ещё отдельные озвучки court.wav / roof.wav / witchwolf.wav — их не подставлял.

## Не пересобрано (29)

**Оригинал найден, но звуковой дорожки нет (24)** — все из `studio-primery/hf/src/` (Higgsfield без звука):
darkfairy-1, horrorturn-1, horrorturn-2, horrorturn-3, knitdoll-1, lightdance-1, lookbook-3, lookbook-6, lookbook-8, perfumechess-1…5, pianist-1, pianist-2, pier-1, productlive-1, productlive-2, stadium-1, stadium-2, stadium-3, supercar-1, supercar-2.

**Дорожка есть, но в ней тишина (3)**:
- lookbook-2 — 03_hf_dda1eecc…: полная цифровая тишина;
- statue-1 — 37_hf_a0987676…: пик −43 дБ, не слышно;
- supercar-3 — 14_hf_b677807f…: пик −36 дБ, почти не слышно.
(statue-1 и supercar-3 могу собрать, если нужен даже такой фон.)

**Оригинал не найден (2)**:
- logointro-1 — версия на сайте (без надписи KARAGER) не совпала ни с одним роликом со звуком на Mac. Старая версия превью с надписью KARAGER = hf/src/09_hf_99999fda… (звук есть) — могу собрать из неё, если подойдёт.
- onephoto-1 (11 сек, лицо → клоун/ведьма/робот) — ролика со звуком с такой картинкой на Mac нет.
