# Осколки — свечение и обрезка обложки: python3 cover.py кадр.png icon.jpg. Кадр снят в cover.html (1920×1188)
import sys, numpy as np
from PIL import Image, ImageFilter, ImageEnhance
a = np.asarray(Image.open(sys.argv[1]).convert('RGB'), float) / 255; H, W, _ = a.shape
br = np.clip((a - .62) / .38, 0, 1); g = np.asarray(Image.fromarray((br * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(26)), float) / 255; a = 1 - (1 - a) * (1 - g * .35)
y, x = np.mgrid[0:H, 0:W]; d = np.hypot((x / W - .46) / .62, (y / H - .42) / .75); warm = np.exp(-(((x / W - .46) / .20)**2 + ((y / H - .36) / .30)**2))[..., None] * np.array([.16, .10, .03])
a = (1 - (1 - a) * (1 - warm)) * (1 - .42 * np.clip(d - .55, 0, 1)**1.4)[..., None]
o = Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).resize((960, 594), Image.LANCZOS); ImageEnhance.Contrast(o).enhance(1.05).save(sys.argv[2], quality=90)
