# emits src/assets/calamities/index.json: the calamity packages shipped in src/assets/calamities, with their manifest palette and parts.
# Run after converting a package (tools: /tmp/cx/conv.py equivalent below) so the game finds it.
import json, os, sys
root = os.path.dirname(os.path.abspath(__file__)) + '/..'
man = json.load(open(root + '/art/muse/manifest.json'))
out = {}
for c in man['calamities']:
    k = c['calamity']; d = root + '/src/assets/calamities/' + k
    if not os.path.isdir(d): continue
    fs = set(os.listdir(d)); ar = set(os.listdir(d + '/arena')) if os.path.isdir(d + '/arena') else set()
    out[k] = {
        'name': c['name'], 'el': c.get('element'), 'pal': c.get('palette', {}), 'tile': (c.get('overlay') or {}).get('tile_m', 4),
        'overlay': all(('overlay_%s.webp' % n) in fs for n in ('albedo', 'normal', 'ormh')),
        'ramp': 'ramp.png' in fs, 'horizon': 'horizon.webp' in fs, 'moon': 'moon.webp' in fs, 'sun': 'sun.webp' in fs,
        'clouds': 'clouds.webp' in fs, 'celestial': 'celestial.webp' in fs,
        'models': {
            'variants': {v['replaces']: os.path.basename(v['file'])[:-4] for v in ((c.get('models') or {}).get('variants') or []) if os.path.exists(d + '/models/' + os.path.basename(v['file'])[:-4] + '.glb.json')},
            'accents': [pc['name'] for pc in (((c.get('models') or {}).get('accents') or {}).get('pieces') or [])] if os.path.exists(d + '/models/accents_%s.glb.json' % k) else [],
        },
        'arena': {s: all(('%s_%s.webp' % (s, n)) in ar for n in ('albedo', 'normal', 'ormh')) for s in ('obstacles', 'ruins')},
    }
json.dump(out, open(root + '/src/assets/calamities/index.json', 'w'), indent=1)
print(len(out), 'packages:', ', '.join(out))
