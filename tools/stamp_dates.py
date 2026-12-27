# Ставит в games.json дату "updated" по последнему коммиту в папке каждой игры.
# Запускается при деплое (.github/workflows/static.yml), можно и руками: python3 tools/stamp_dates.py
import json, os, subprocess, sys
root = sys.argv[1] if len(sys.argv) > 1 else '.'
p = os.path.join(root, 'games.json')
d = json.load(open(p, encoding='utf-8'))
n = 0
for g in d.get('games', []):
    path = g.get('path') or ''
    if not path or '://' in path:
        continue
    dr = os.path.dirname(path) or path
    if not os.path.exists(os.path.join(root, dr)):
        continue
    day = subprocess.run(['git', '-C', root, 'log', '-1', '--format=%cs', '--', dr],
                         capture_output=True, text=True).stdout.strip()
    if day and day > (g.get('updated') or ''):
        g['updated'] = day
        n += 1
json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print('stamped', n)
