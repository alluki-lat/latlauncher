# собирает index.html: шапка + блок nozoom из лаунчера + тело. Версию ?v= берёт из games.json и ставит во все модули
import json, os, re
H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(H)); G = os.path.join(ROOT, 'games/placeholdername')
l = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read(); k = l.index('<!--nozoom-->'); e = l.index('</script>', k) + 9
g = [x for x in json.load(open(os.path.join(ROOT, 'games.json'), encoding='utf-8'))['games'] if x['id'] == 'placeholdername']; v = g[0]['version'] if g else 1
rd = lambda n: open(os.path.join(H, 'page', n), encoding='utf-8').read().rstrip('\n'); fix = lambda s: re.sub(r"(\.js)\?v=\d+(?=['\"])", lambda m: m[1] + '?v=' + str(v), s)
s = '<!DOCTYPE html>\n<html lang="ru"><head><meta charset="utf-8">\n' + l[k:e] + '\n' + rd('head.html') + '\n</head><body>\n' + fix(rd('body.html')) + '\n</body></html>\n'
open(os.path.join(G, 'index.html'), 'w', encoding='utf-8').write(s); n = 0
for f in sorted(os.listdir(os.path.join(G, 'js'))):
    p = os.path.join(G, 'js', f); a = open(p, encoding='utf-8').read(); b = re.sub(r"three\.module\.min\.js\?v=\d+", 'three.module.min.js?v=160', fix(a))
    if a != b: open(p, 'w', encoding='utf-8').write(b); n += 1
print('index.html', len(s), 'версия', v, 'модулей обновлено', n)
