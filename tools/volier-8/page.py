# собирает index.html: шапка + блок nozoom из лаунчера + тело
import sys
G = '/home/claude/v8/game/'; l = open('/home/claude/latlauncher/index.html').read(); k = l.index('<!--nozoom-->'); e = l.index('</script>', k) + 9
s = '<!DOCTYPE html>\n<html lang="ru"><head><meta charset="utf-8">\n' + l[k:e] + '\n' + open(G + 'head.html').read().rstrip('\n') + '\n</head><body>\n' + open(G + 'body.html').read().rstrip('\n') + '\n</body></html>\n'
o = open(G + 'index.html').read(); open(G + 'index.html', 'w').write(s); print('index.html', len(s), 'было', len(o))
