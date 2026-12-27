# Вольер 8: откуда берётся картинка, звук и свет

Готовая игра лежит в `games/volier-8`. Здесь — скрипты, которыми сделаны модели, текстуры, запечённый свет, звуки, и проверки. Игре они не нужны.

## Рабочая папка
Скрипты ждут, что всё лежит в `/home/claude/v8`:

```
mkdir -p /home/claude/v8/{out,shots} && cp -r tools/volier-8/* /home/claude/v8/
cp -r games/volier-8 /home/claude/v8/game && cp /home/claude/v8/page/* /home/claude/v8/game/
cp /home/claude/v8/game/a/* /home/claude/v8/out/
pip install --break-system-packages bpy opencv-python-headless scikit-image fast-simplification playwright
```

`page.py` собирает `index.html` из `head.html` (стили), блока `<!--nozoom-->` из лаунчера и `body.html`. Правь `head.html` и `body.html`, а не `index.html`. Эти два файла хранятся в `tools/volier-8/page`, в `games/` их не клади.

## Что чем делается
Все команды — из папки `blend`, результат падает в `out/`, потом `./sync.sh` копирует его в `game/a`.

| Скрипт | Что делает |
| --- | --- |
| `robot.py robot export`, `robot.py clone export` | робот и клон: скелет, две детализации, запечённые карты |
| `monster.py export` | монстр: форма из SDF (`mon_sdf.c`, собрать `gcc -O3 -march=native -ffast-math -o /tmp/mon_sdf mon_sdf.c -lm`), скелет на 8 лап |
| `heli.py export`, `props.py export` | вертолёт с клешнёй, всё оборудование |
| `tex.py`, `decals.py` | бесшовные текстуры, надписи и плакаты. Барханы считает `dunes.c` |
| `kit.py`, `car.py` | детали построек, машины, грузовик |
| `yard.py map`, `yard.py look`, `yard.py export` | вольер: столкновения, превью, свет. Экспорт идёт около 25 минут на двух ядрах |
| `lab.py lab export`, `lab.py pad export` | лаборатория и крыша со светом |
| `sound.py` | все звуки, синтез в numpy, `snd.bin` |
| `icons.py` | иконки вещей |

Сетки лежат в своём формате `.bin` (читает `pack()` в `js/gfx.js`): квантованные вершины, второй слой развёртки под карту света. `yard.bin`, `yard_l`, `ground_l` и `yard.json` всегда обновляй вместе. `ground_l` нужна ещё и роботам: по ней они светлеют и темнеют, поэтому в домах она запечена на уровне пола.

## Проверки
- `node simtest.mjs out/ 8 12` — 12 партий по 8 дней одними ботами: сколько выживает, время кадра, ошибки.
- `node prof.mjs` — скорость поиска пути и достижимость укрытий и капсул.
- `node fuzz.mjs ./out/ 4` — случайные и битые действия игроков: партия у хоста не должна падать.
- `python3 t.py <сценарий> [ширина высота]` — сценарии из `sc/` в Chrome, снимки в `shots/`. Полезные: `lab`, `pad`, `tour`, `inside`, `obs`, `g` (эвакуация и ведомость), `m` (телефон), `q` (все качества), `save`, `acc` (доступ), `icon` (обложка).
- `python3 t.py net` — партия вдвоём через свой сервер комнат: сначала `cd peer && npm i peer@1`.

## Текстуры и Safari
Маска краски и свечения лежит в альфе в пределах 128..255 (в шейдере `clamp(a*2-1)`). Не опускай её до нуля: Safari и Pillow множат цвет на альфу, и пустые места становятся чёрными. За это отвечает `blend/amap.py`.
