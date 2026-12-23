# contact sheets for base+part races: male and female rows (front, 3/4, back, face, face 3/4, plain set, night 3/4), with the game's
# race description (no concept sheet exists for these races). usage: partsheet.py <shotdir> <outdir> race...
import sys, os
from PIL import Image, ImageDraw, ImageFont
SH, OUT, RACES = sys.argv[1], sys.argv[2], sys.argv[3:]; os.makedirs(OUT, exist_ok=True)
try: F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 20); FS = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 16)
except Exception: F = FS = ImageFont.load_default()
H = 460
DESC = {'highelf': 'High Elf: tall, long-lived scholars of the old star-magic', 'woodelf': 'Wood Elf: fleet foresters who read the wind like a map',
        'darkelf': 'Dark Elf: exiles of the deep gloom, patient and exact', 'dwarf': 'Dwarf: barrel-chested delvers who never forgive and never tire',
        'orc': 'Orc: warband kin who measure a life in scars', 'halfling': 'Halfling: hearth-lovers with uncanny luck and big appetites',
        'tiefling': 'Tiefling: horned, hot-blooded, and stared at everywhere they go', 'dragonborn': "Dragonborn: scaled warriors who carry a dragon's pride",
        'goliath': 'Goliath: mountain giants who treat doorframes as suggestions', 'gnome': 'Gnome: tinkerers who treat magic as a very interesting machine',
        'goblin': 'Goblin: small, loud, and very hard to pin down', 'aasimar': 'Aasimar: mortals touched by the heavens', 'halfelf': 'Half-Elf: two bloodlines, one road',
        'halforc': 'Half-Orc: born between warband and town', 'duergar': 'Duergar: grey dwarves of the deepest halls', 'firbolg': 'Firbolg: gentle forest giants',
        'fey': 'Fey: moonlit tricksters bound by oaths', 'dhampir': 'Dhampir: half-living children of the night', 'revenant': 'Revenant: the dead who refused to stay that way',
        'emberkin': 'Emberkin: folk born from fire', 'undine': 'Undine: water-born folk', 'shardborn': 'Shardborn: living crystal that sings when struck',
        'beastkin': 'Beastkin: pack-minded wanderers with fangs and tails', 'felinari': 'Felinari: cat-folk', 'kobold': 'Kobold: small dragon-kin', 'minotaur': 'Minotaur: horned giants', 'saurian': 'Saurian: cold-blooded marsh folk'}
def shot(n, box=(0.16, 0.06, 0.84, 0.94)):
    p = os.path.join(SH, n + '.png')
    if not os.path.exists(p): im = Image.new('RGB', (260, H), (40, 40, 40)); ImageDraw.Draw(im).text((10, 10), 'missing', fill=(255, 80, 80), font=FS); return im
    im = Image.open(p).convert('RGB'); w, h = im.size; im = im.crop((int(w * box[0]), int(h * box[1]), int(w * box[2]), int(h * box[3])))
    return im.resize((int(im.width * H / im.height), H), Image.LANCZOS)
def row(title, ims, labels):
    w = sum(i.width for i in ims) + 12 * (len(ims) + 1); r = Image.new('RGB', (w, H + 64), (24, 22, 20)); d = ImageDraw.Draw(r)
    d.text((12, 6), title, fill=(232, 210, 160), font=F); x = 12
    for im, lb in zip(ims, labels): r.paste(im, (x, 36)); d.text((x + 4, 40 + H), lb, fill=(200, 200, 200), font=FS); x += im.width + 12
    return r
FACE = (0.1, 0.0, 0.9, 0.8)
REFN = {'highelf': 'High_Elf', 'woodelf': 'Wood_Elf', 'darkelf': 'Dark_Elf', 'dwarf': 'Dwarf', 'orc': 'Orc', 'halfling': 'Halfling', 'tiefling': 'Tiefling', 'dragonborn': 'Dragonborn', 'goliath': 'Goliath', 'gnome': 'Gnome', 'goblin': 'Goblin', 'aasimar': 'Aasimar', 'halfelf': 'Half-Elf', 'halforc': 'Half-Orc', 'duergar': 'Duergar', 'firbolg': 'Firbolg', 'fey': 'Fey', 'dhampir': 'Dhampir', 'revenant': 'Revenant', 'emberkin': 'Emberkin', 'undine': 'Undine', 'shardborn': 'Shardborn', 'beastkin': 'Beastkin', 'felinari': 'Felinari', 'kobold': 'Kobold', 'minotaur': 'Minotaur', 'saurian': 'Saurian'}
def ref(race, sx, k):
    # turnaround sheet (1920x1080): front, side, back, 3/4 portrait from left to right
    p = '/home/claude/blendws/refs/races/%s_%s.webp' % (REFN.get(race, race), sx)
    if not os.path.exists(p): return shot('__none__')
    im = Image.open(p).convert('RGB'); w, h = im.size
    box = [(0.0, 0.0, 0.25, 1.0), (0.25, 0.0, 0.45, 1.0), (0.45, 0.0, 0.66, 1.0), (0.66, 0.0, 1.0, 1.0)][k]
    im = im.crop((int(w * box[0]), int(h * box[1]), int(w * box[2]), int(h * box[3]))); return im.resize((int(im.width * H / im.height), H), Image.LANCZOS)
for race in RACES:
    rows = []
    for sx, sn in (('m', 'male'), ('f', 'female')):
        P = 'P_%s_%s_' % (race, sx)
        rows.append(row('%s (%s): turnaround reference beside the in-game render' % (DESC.get(race, race), sn),
                        [ref(race, sx, 0), shot(P + '0'), ref(race, sx, 2), shot(P + '2'), ref(race, sx, 3), shot(P + 'face_0', FACE), shot(P + 'face_3', FACE)],
                        ['ref front', 'game front', 'ref back', 'game back', 'ref portrait', 'game face', 'game face 3/4']))
        rows.append(row('%s (%s): more in-game views' % (race, sn), [shot(P + '1'), shot(P + 'plain_1'), shot(P + 'night_1')], ['3/4 (plain set)', 'coat set (armed)', 'night 3/4 (plain set)']))
    W = max(r.width for r in rows); o = Image.new('RGB', (W, sum(r.height for r in rows)), (24, 22, 20)); y = 0
    for r in rows: o.paste(r, (0, y)); y += r.height
    p = os.path.join(OUT, 'rc_part_' + race + '.png'); o.save(p); print(p, o.size)
