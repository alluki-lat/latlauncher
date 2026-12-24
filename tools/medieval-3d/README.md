# Модели Enhanced+ (Medieval)

Всё собирается скриптами через Blender (`pip install bpy`, плюс `embreex scipy opencv-python cairocffi`).

- `kit.py` — лепка, запекание затенения, экспорт в `.glb`
- `human.py`, `gear.py` — тело из MakeHuman (CC0), скелет, одежда, оружие, симуляция ткани
- `heroes.py [h0 h1 … w m]` — герои и солдаты, `mons.py [gb gs og sk z sq bear]` — монстры, ученик, медведь
- `nature.py`, `build_.py` — природа и постройки
- `stage.py` — реквизит сцены меню (постамент, жаровни, знамёна, горы) → `models/stage.glb`
- `ui.py <папка>` — рамки, кнопки и подложки меню: детали лепятся в Blender, снимаются в Cycles и кладутся в `games/medieval/ep/ui/*.webp`
- `textures.py` — текстуры земли (`ta.webp`, `tn.webp`, `tw.webp`, кладутся в `games/medieval/ep/`)
- `view.py models/h0.glb out.jpg '{"tilt":0.38}'` — посмотреть модель тем же светом, что в игре (Playwright)

MakeHuman: `git clone --depth 1 --filter=blob:none --sparse https://github.com/makehumancommunity/makehuman`, затем
`git sparse-checkout set --no-cone makehuman/data/3dobjs makehuman/data/targets/macrodetails makehuman/data/rigs`.
Путь к папке `makehuman/data/` передаётся переменной `MH`.
