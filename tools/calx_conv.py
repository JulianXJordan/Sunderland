# convert one calamity package from art/muse/calamities/<key> into src/assets/calamities/<key>
import sys, os
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
os.makedirs(dst + '/arena', exist_ok=True)
key = os.path.basename(src.rstrip('/'))
def webp(a, b, q=88):
    im = Image.open(a); im.save(b, 'WEBP', quality=q, method=6)
for sub, names in (('overlay', ['albedo', 'normal', 'ormh']),):
    for n in names:
        p = '%s/overlay/%s_overlay_%s.png' % (src, key, n)
        if os.path.exists(p): webp(p, '%s/overlay_%s.webp' % (dst, n))
sky = src + '/sky'
if os.path.isdir(sky):
    for f in os.listdir(sky):
        nm = f[len(key) + 1:-4]
        if nm == 'sky_ramp':
            im = Image.open(sky + '/' + f).convert('RGB').resize((1, 256), Image.BOX); im.save(dst + '/ramp.png')
        else: webp(sky + '/' + f, '%s/%s.webp' % (dst, nm), 90)
ar = src + '/arena'
if os.path.isdir(ar):
    for f in os.listdir(ar):
        webp(ar + '/' + f, '%s/arena/%s.webp' % (dst, f[len(key) + 1:-4]))
print(key, sorted(os.listdir(dst)), sorted(os.listdir(dst + '/arena')))
