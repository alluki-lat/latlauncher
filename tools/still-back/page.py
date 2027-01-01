# собирает index.html: шапка + блок nozoom из лаунчера + тело. Версию ?v= берёт из games.json и ставит во все модули
import json, os, re
H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(H)); G = os.path.join(ROOT, 'games/still-back')
l = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read(); k = l.index('<!--nozoom-->'); e = l.index('</script>', k) + 9
g = [x for x in json.load(open(os.path.join(ROOT, 'games.json'), encoding='utf-8'))['games'] if x['id'] == 'still-back']; v = g[0]['version'] if g else 1
def on(c):
    # @on lo{.a,.b{..}} -> .lo .a,.lo .b{..}: размер экрана берём свой (картинка на телефоне бывает повёрнута), поэтому media тут не годится
    while True:
        m = re.search(r'@on (\w+)\{', c)
        if not m: return c
        i = m.end(); d = 1
        while d: d += {'{': 1, '}': -1}.get(c[i], 0); i += 1
        q = re.sub(r'([^{}]+)\{([^{}]*)\}', lambda r: ','.join('.' + m[1] + ' ' + x.strip() for x in r[1].split(',')) + '{' + r[2] + '}', c[m.end():i - 1]); c = c[:m.start()] + q + c[i:]
rd = lambda n: open(os.path.join(H, 'page', n), encoding='utf-8').read().rstrip('\n'); fix = lambda s: re.sub(r"(\.js)\?v=\d+(?=['\"])", lambda m: m[1] + '?v=' + str(v), s)
s = '<!DOCTYPE html>\n<html lang="ru"><head><meta charset="utf-8">\n' + l[k:e] + '\n' + on(rd('head.html')) + '\n</head><body>\n' + fix(rd('body.html')) + '\n</body></html>\n'
open(os.path.join(G, 'index.html'), 'w', encoding='utf-8').write(s); n = 0
for f in sorted(os.listdir(os.path.join(G, 'js'))):
    p = os.path.join(G, 'js', f); a = open(p, encoding='utf-8').read(); b = re.sub(r"three\.module\.min\.js\?v=\d+", 'three.module.min.js?v=160', fix(a))
    if a != b: open(p, 'w', encoding='utf-8').write(b); n += 1
print('index.html', len(s), 'версия', v, 'модулей обновлено', n)
