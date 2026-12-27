# маска в альфе держится в 128..255: Safari теряет цвет там, где альфа 0. Меняет только альфу, цвет не пережимает
import struct, io, sys, glob
import numpy as np
from PIL import Image
def chunks(b):
    i = 12; o = []
    while i < len(b): t = b[i:i + 4]; n = struct.unpack('<I', b[i + 4:i + 8])[0]; o.append((t, b[i + 8:i + 8 + n])); i += 8 + n + (n & 1)
    return o
def fix(p):
    b = open(p, 'rb').read(); im = Image.open(p)
    if im.mode != 'RGBA': return
    a = np.asarray(im)[..., 3]
    if a.min() >= 128: return
    q = np.dstack([np.full(a.shape + (3,), 128, np.uint8), 128 + (a >> 1)]).astype(np.uint8); s = io.BytesIO(); Image.fromarray(q).save(s, 'WEBP', quality=10, method=5, exact=True); al = dict(chunks(s.getvalue()))[b'ALPH']; body = b''
    for t, d in chunks(b): d = al if t == b'ALPH' else d; body += t + struct.pack('<I', len(d)) + d + (b'\0' if len(d) & 1 else b'')
    open(p, 'wb').write(b'RIFF' + struct.pack('<I', len(body) + 4) + b'WEBP' + body); c = np.asarray(Image.open(p)); c0 = np.asarray(im); print(p.split('/')[-1], len(b) // 1024, '→', (len(body) + 12) // 1024, 'КБ, цвет цел:', (c[..., :3] == c0[..., :3]).all(), 'альфа', c[..., 3].min(), c[..., 3].max())
def half(im, d=2):
    """уменьшает без умножения на альфу: Pillow сам множит RGBA и чернит цвет там, где маска пустая"""
    z = (im.width // d, im.height // d); return im.resize(z, Image.LANCZOS) if im.mode != 'RGBA' else Image.merge('RGBA', [c.resize(z, Image.LANCZOS) for c in im.split()])
if __name__ == '__main__':
    for n in ('robot', 'clone', 'heli', 'prop', 'mon'):
        p = f'/home/claude/v8/out/{n}_c'; fix(p + '.webp'); im = Image.open(p + '.webp'); im.load(); half(im).save(p + 's.webp', quality=89, method=5, exact=True); a = np.asarray(Image.open(p + 's.webp').convert('RGB')).astype(float).mean((0, 1)); b = np.asarray(im.convert('RGB')).astype(float).mean((0, 1)); print(n, 'средний цвет', b.round(1), '→', a.round(1), len(open(p + 's.webp', 'rb').read()) // 1024, 'КБ')
