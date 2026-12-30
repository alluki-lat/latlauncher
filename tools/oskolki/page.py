# Осколки — собирает index.html: общий блок LAT Launcher (<!--nozoom-->) берётся из лаунчера, чтобы не разошёлся, и проставляет ?v= всем модулям
# python3 page.py <репозиторий latlauncher> <папка игры> <версия>
import sys, re, pathlib
repo, game, ver = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]), int(sys.argv[3])
L = (repo / 'index.html').read_text(encoding='utf-8'); a = L.index('<!--nozoom-->'); b = L.index('</script>', a) + 9; block = L[a:b]
page = f'''<!DOCTYPE html>
<html lang="ru"><head><meta charset="utf-8">
{block}
<meta name="viewport" content="width=device-width,initial-scale=1,minimum-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover,shrink-to-fit=no">
<meta name="theme-color" content="#141c38"><title>Осколки</title><meta name="description" content="Шахматы, где осколки чужих фигур делают сильнее твои: разовые и вечные прокачки, проклятия, рейтинг Эло, бот и онлайн.">
<meta property="og:title" content="Осколки"><meta property="og:description" content="Шахматы с прокачкой фигур. Игра по приглашению в LAT Launcher."><meta property="og:image" content="https://alluki-lat.github.io/latlauncher/games/oskolki/icon.jpg">
<link rel="icon" href="icon.jpg"><link rel="preload" href="ui/com-900.woff2" as="font" type="font/woff2" crossorigin><link rel="modulepreload" href="three.module.min.js"><link rel="stylesheet" href="ui/style.css?v={ver}">
</head><body class="port" data-scr="load">
<canvas id="cv" aria-label="Шахматная доска"></canvas>
<div id="menu" class="hide"></div>
<div id="game" class="hide"><div id="b1" class="bar"></div><div id="hole"><div id="fly" aria-live="polite"></div><div id="note" aria-live="assertive"></div></div><div id="b0" class="bar"></div><div id="log"></div><div id="pan"></div></div>
<div id="dlg" class="hide"></div><div id="toast" role="status"></div>
<div id="load"><div class="tt" style="width:min(620px,84vw);min-height:80px"></div><i><b id="lb"></b></i><p id="lt">Расставляю фигуры…</p></div>
<noscript>Для игры нужен JavaScript.</noscript>
<script>addEventListener('error',function(e){{var l=document.getElementById('lt');if(l&&!window.OSK_OK)l.textContent='Не удалось запустить игру. Обнови страницу. '+(e.message||'')}},true)</script>
<script type="module" src="js/main.js?v={ver}"></script>
</body></html>
'''
(game / 'index.html').write_text(page, encoding='utf-8')
for f in (game / 'js').glob('*.js'):
    s = f.read_text(encoding='utf-8'); t = re.sub(r"((?:from |import\(|new URL\()'\.{1,2}/[\w./]+?\.js)(\?v=\d+)?'", lambda m: f"{m.group(1)}?v={ver}'" if 'three.module' not in m.group(1) else m.group(1) + "'", s)
    if f.name == 'main.js': t = re.sub(r'export const VER = \d+', f'export const VER = {ver}', t)
    if t != s: f.write_text(t, encoding='utf-8')
print('ok, v', ver)
