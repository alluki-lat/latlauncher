# доступ: подменяю адрес сайта локальными файлами и ответы Firestore
import mimetypes, os
BASE = 'https://alluki-lat.github.io/latlauncher/'; GATE = '0a83526b99233badb09205a2b6ad0edbb40fb22596bf6523a9b08c74d1843042'
def run1(b, name, acc, gate, only, grant=None, pub=False, login=None):
    c = b.new_context(viewport={'width': 900, 'height': 520}); log = []
    def h(r):
        u = r.request.url.split('?')[0]
        if u.startswith(BASE):
            f = u[len(BASE):]
            if f == 'games.json': return r.fulfill(status=200, content_type='application/json', body=json.dumps({'games': [{'id': 'volier-8', **({'only': only} if only else {})}]}))
            f = f.replace('games/volier-8/', '', 1) or 'index.html'; q = '/home/claude/v8/game/' + f
            if os.path.isfile(q): return r.fulfill(status=200, content_type={'.js': 'text/javascript', '.webp': 'image/webp', '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2'}.get(os.path.splitext(q)[1], 'application/octet-stream'), body=open(q, 'rb').read())
            return r.fulfill(status=404, body='')
        if 'firestore' in u:
            log.append(u.split('/documents')[1]); d = lambda **k: r.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps({'fields': {a: {'stringValue': v} for a, v in k.items()}}))
            if r.request.method == 'OPTIONS': return r.fulfill(status=204, headers={'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*'})
            if '/games/' in u: return d(acc='pub') if pub else r.fulfill(status=404, headers={'Access-Control-Allow-Origin': '*'}, body='{}')
            if '/grants/' in u: return d(uid=acc['uid']) if grant else r.fulfill(status=404, headers={'Access-Control-Allow-Origin': '*'}, body='{}')
            if '/users/' in u: return d(login=login or acc['login'])
            return r.fulfill(status=200, headers={'Access-Control-Allow-Origin': '*'}, body='{}')
        return r.abort()
    c.route('**/*', h); c.add_init_script("try{%s%s}catch(e){}" % (("localStorage.setItem('medieval-acc',%s);" % json.dumps(json.dumps(acc))) if acc else '', "localStorage.setItem('lat.gate','%s');" % GATE if gate else '')); p = c.new_page(); er = []; p.on('pageerror', lambda e: er.append(str(e)[:200])); p.goto(BASE + 'games/volier-8/index.html?q=0&t=1', wait_until='domcontentloaded'); t0 = time.time(); res = '?'
    while time.time() - t0 < 60:
        s = p.evaluate("()=>[window.V8&&V8.mode,document.getElementById('gate').classList.contains('hide')?'':document.getElementById('gate').innerText.slice(0,160)]")
        if s[1]: res = 'ГЕЙТ: ' + s[1].replace('\n', ' / '); break
        if s[0] == 'menu': p.wait_for_timeout(1500); g = p.evaluate("()=>document.getElementById('gate').classList.contains('hide')?'':document.getElementById('gate').innerText.slice(0,160)"); res = 'ИГРА' if not g else 'ПОЗЖЕ ГЕЙТ: ' + g.replace('\n', ' / '); break
        time.sleep(.3)
    print(name, '→', res, log, er); 
    if name.startswith('чужой без'): p.screenshot(path='/home/claude/v8/shots/gate.png')
    c.close()
now = int(time.time() * 1000) + 3000000; A = lambda l, **k: dict(uid='u_' + l, login=l, nick=l, it='tok', rt='r', exp=now, verified=True, **k)
with sync_playwright() as pw:
    b = chrome(pw)
    run1(b, 'без входа', None, False, ['null_zxc']); run1(b, 'null_zxc', A('null_zxc'), True, ['null_zxc']); run1(b, 'чужой без приглашения', A('petya'), True, ['null_zxc']); run1(b, 'чужой с приглашением', A('petya'), True, ['null_zxc'], grant=True); run1(b, 'открыта всем', A('petya'), True, ['null_zxc'], pub=True); run1(b, 'подменил логин', A('null_zxc'), True, ['null_zxc'], login='petya'); b.close()
