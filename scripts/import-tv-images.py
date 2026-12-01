"""Attach processed product photos (public/images/products/tv/*.webp) to data/catalog/tvs.json.
Usage: python3 -I scripts/import-tv-images.py data/catalog/tvs.json tv-images.json"""
import json, os, sys

catalog_path, images_path = sys.argv[1:]
cat = json.load(open(catalog_path))
entries = json.load(open(images_path))['images']
by_family = {}
for key, e in entries.items():
    family = key.split('__')[0]
    base = os.path.splitext(e['file'])[0]
    if not os.path.exists(f'public/images/products/tv/{base}.webp'):
        print('missing processed file for', key); continue
    img = {'file': f'{base}.webp', 'credit': e['credit'], 'source': e.get('page_url') or e.get('image_url')}
    if e.get('sizes'):
        img['sizes'] = e['sizes']
    by_family.setdefault(family, []).append(img)

n = 0
for fam in cat['families']:
    imgs = by_family.get(fam['slug'])
    if imgs:
        fam['images'] = sorted(imgs, key=lambda i: (i.get('sizes') or [0])[0])
        n += 1
    else:
        fam.pop('images', None)
json.dump(cat, open(catalog_path, 'w'), indent=2, ensure_ascii=False)
open(catalog_path, 'a').write('\n')
print(f'{n} families with photos')
