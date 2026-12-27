# склейка снимков: python3 col.py выход столбцов ширина имена...
import sys
from PIL import Image
o, n, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); L = [Image.open(f'/home/claude/v8/shots/{k}.jpg') for k in sys.argv[4:]]; h = round(L[0].height * w / L[0].width); r = -(-len(L) // n); W = Image.new('RGB', (n * w + (n - 1) * 8, r * h + (r - 1) * 8), (255, 255, 255))
for i, a in enumerate(L): W.paste(a.resize((w, h)), ((i % n) * (w + 8), (i // n) * (h + 8)))
W.save(f'/home/claude/v8/shots/{o}.jpg', quality=86)
