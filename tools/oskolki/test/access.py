# Осколки — кого пускает игра: python3 access.py. Аккаунт, список only, приглашение и «открыта всем» подменяются
import json; from browser import serve, chrome, local, URL
GATE = '0a83526b99233badb09205a2b6ad0edbb40fb22596bf6523a9b08c74d1843042'; srv = serve(); p, b = chrome()
def go(name, want, login='', docs={}, gate=1, verified=True, cat=None, down=0):
    c = b.new_context(viewport={'width': 390, 'height': 700}); local(c); acc = json.dumps({'uid': 'U9', 'login': login, 'nick': login, 'verified': verified, 'it': 'T', 'rt': 'R', 'exp': 9e15})
    c.add_init_script("window.OSK_TEST=1;window.OSK_HOSTED=1;window.OSK_DOC='http://127.0.0.1:8123/docs';" + (f"localStorage.setItem('medieval-acc',{json.dumps(acc)});" if login else '') + (f"localStorage.setItem('lat.gate','{GATE}');" if gate else ''))
    def doc(r):
        k = r.request.url.split('/docs/')[-1].split('?')[0]
        if down: return r.abort()
        r.fulfill(status=200 if k in docs else 404, content_type='application/json', body=json.dumps({'name': 'x/' + k, 'fields': docs.get(k, {})}))
    c.route('**/docs/**', doc); c.route('**/games.json*', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps({'games': [cat]})) if cat else r.fulfill(status=404, body='')); g = c.new_page(); g.goto(URL)
    g.wait_for_function("()=>window.OSK_OK||document.querySelector('#lt .btn')", timeout=120000); got = 'игра' if g.evaluate('()=>!!window.OSK_OK') else g.evaluate("()=>document.getElementById('lt').innerText.replace(/\\n+/g,' ')"); print('✓' if (got == want if want == 'игра' else want in got) else '✗', name, '→', got[:110]); c.close()
s = lambda v: {'stringValue': v}; only = {'id': 'oskolki', 'only': ['null_zxc', 'stariy_bog']}
go('без входа', 'Войди'); go('вход без проверки почты', 'Войди', 'null_zxc', verified=False); go('null_zxc', 'игра', 'null_zxc', cat=only); go('stariy_bog', 'игра', 'Stariy_Bog', cat=only); go('каталог не открылся, свой', 'игра', 'stariy_bog')
go('чужой', 'по приглашению', 'petya', cat=only); go('чужой с приглашением', 'игра', 'petya', {'grants/oskolki_U9': {'uid': s('U9')}}, cat=only); go('открыта в студии', 'игра', 'petya', {'games/oskolki': {'acc': s('pub')}}, cat=only); go('открыта в каталоге', 'игра', 'petya', cat={'id': 'oskolki'}); go('чужой без сети', 'интернет', 'petya', cat=only, down=1)
b.close(); p.stop(); srv.shutdown()
