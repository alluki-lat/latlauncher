# Жив или ИИ — исходники

Игра собирается в один файл `games/quantum-cat/index.html`.

1. `npm i`
2. `python3 fonts.py` — шрифты в `src/fonts.css`
3. `python3 build.py ../../games/quantum-cat/index.html`

- `src/main.js` — правила, хост/гость (PeerJS), интерфейс; `src/data.js` — модификаторы и тексты; `src/audio.js` — микрофон, интонации, фильтр коробки, ElevenLabs, Gemini; `src/scene.js` — 3D; `sculpt.py` — лепит котов в `src/cats.bin`.
- Главный — хост: он решает роли, держит ключи и отдаёт гостю только готовый звук. Ключи в репозиторий не класть.
- Блок `<!--nozoom-->` `build.py` сам берёт свежий из `index.html` лаунчера.
- Тесты: `e2e.mjs` — партия в двух браузерах, `solo.mjs` — тренировка. При изменении сообщений между игроками поднимай `VER` в `src/data.js`.
- Доступ: поле `only` у `quantum-cat` в `games.json`. Игра сама сверяет логин (`src/access.js`), хост проверяет гостя.
