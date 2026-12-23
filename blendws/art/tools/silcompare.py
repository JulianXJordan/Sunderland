# side-by-side silhouette comparison, every figure scaled to the same height: reference (refsil.py: front,side per figure, one row)
# vs ours (silsheet.py: row 0 front, row 1 side). usage: silcompare.py out.png ref.png nref ours.png nours [title]
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
out, refp, nref, ourp, nour = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4], int(sys.argv[5]); title = sys.argv[6] if len(sys.argv) > 6 else ''
H = 520
def fig(im):
    a = np.array(im.convert('L')) < 128; ys, xs = np.nonzero(a)
    if not len(ys): return Image.new('L', (60, H), 255)
    c = im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)).convert('L'); return c.resize((max(1, int(c.width * H / c.height)), H))
R = Image.open(refp); w = R.width / (2 * nref); refs = [[fig(R.crop((int((2 * i + k) * w), 0, int((2 * i + k + 1) * w), R.height))) for k in (0, 1)] for i in range(nref)]
O = Image.open(ourp); w2 = O.width / nour; h2 = (O.height - 30) / 2; ours = [[fig(O.crop((int(i * w2), int(k * h2), int((i + 1) * w2), int((k + 1) * h2)))) for k in (0, 1)] for i in range(nour)]
cols = []
for i in range(max(nref, nour)):
    for lab, L in (('reference', refs), ('in-game build', ours)):
        if i < len(L): cols.append((lab, L[i]))
W = sum(max(a.width, b.width) * 2 + 40 for _, (a, b) in cols) + 40; o = Image.new('L', (W, H + 80), 255); d = ImageDraw.Draw(o)
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 16); d.text((10, 6), title, fill=0, font=F); x = 20
for lab, (a, b) in cols:
    o.paste(a, (x, 40)); o.paste(b, (x + a.width + 20, 40)); d.text((x, H + 50), lab + ' (front | side)', fill=0, font=F); x += a.width + b.width + 60
o.save(out); print(out, o.size)
