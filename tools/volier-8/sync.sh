#!/bin/bash
# готовые файлы Blender -> папка игры
O=/home/claude/v8/out; A=/home/claude/v8/game/a; cp $O/*.webp $O/*.bin $O/*.json $O/dunes.png $A/ 2>/dev/null
python3 - <<'P'
from PIL import Image; import glob, os
for f in glob.glob('/home/claude/v8/shots/ic_*.png'):
    im = Image.open(f).convert('RGBA'); b = im.getbbox(); im = im.crop(b) if b else im; s = max(im.size); q = Image.new('RGBA', (s + 8, s + 8), (0, 0, 0, 0)); q.paste(im, ((s + 8 - im.width) // 2, (s + 8 - im.height) // 2)); q.resize((160, 160), Image.LANCZOS).save('/home/claude/v8/game/a/' + os.path.basename(f)[:-4] + '.webp', quality=88)
P
du -sh $A
