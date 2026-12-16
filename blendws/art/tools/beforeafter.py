# before/after strip per race: ref portrait | before face 3/4 | after face 3/4 | before front | after front | after back, both sexes
import sys, os
from PIL import Image, ImageDraw, ImageFont
B, A, OUT = sys.argv[1], sys.argv[2], sys.argv[3]; RACES = sys.argv[4:]; os.makedirs(OUT, exist_ok=True)
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 20); H = 420
REFN = {'highelf': 'High_Elf', 'woodelf': 'Wood_Elf', 'darkelf': 'Dark_Elf', 'dwarf': 'Dwarf', 'orc': 'Orc', 'halfling': 'Halfling'}
def sh(d, n, box):
    p = os.path.join(d, n + '.png'); im = Image.open(p).convert('RGB') if os.path.exists(p) else Image.new('RGB', (600, 800), (60, 0, 0)); w, h = im.size
    im = im.crop((int(w * box[0]), int(h * box[1]), int(w * box[2]), int(h * box[3]))); return im.resize((int(im.width * H / im.height), H))
def ref(r, s):
    im = Image.open('/home/claude/blendws/refs/races/%s_%s.webp' % (REFN[r], s)).convert('RGB'); w, h = im.size
    im = im.crop((int(w * 0.66), 0, w, h)); return im.resize((int(im.width * H / im.height), H))
FACE = (0.15, 0.2, 0.95, 0.95); BODY = (0.2, 0.1, 0.8, 0.9)
for r in RACES:
    rows = []
    for s in 'mf':
        P = 'P_%s_%s_' % (r, s)
        ims = [ref(r, s), sh(B, P + 'face_3', FACE), sh(A, P + 'face_3', FACE), sh(A, P + 'face_0', FACE), sh(B, P + '0', BODY), sh(A, P + '0', BODY), sh(A, P + '2', BODY)]
        lab = ['sheet', 'BEFORE face 3/4', 'AFTER face 3/4', 'AFTER face', 'BEFORE front', 'AFTER front', 'AFTER back']
        W = sum(i.width for i in ims) + 10 * 8; row = Image.new('RGB', (W, H + 40), (22, 20, 18)); d = ImageDraw.Draw(row); x = 10
        for im, l in zip(ims, lab): row.paste(im, (x, 34)); d.text((x + 4, 6), l, fill=(230, 205, 150), font=F); x += im.width + 10
        rows.append(row)
    o = Image.new('RGB', (max(x.width for x in rows), sum(x.height for x in rows)), (22, 20, 18)); y = 0
    for x in rows: o.paste(x, (0, y)); y += x.height
    p = os.path.join(OUT, 'ba_%s.png' % r); o.save(p); print(p)
