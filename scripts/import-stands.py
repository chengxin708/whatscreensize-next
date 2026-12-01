"""Merge TV stand research into data/catalog/tvs.json (per SKU: widthIn, stand, standSource).
Usage: python3 -I scripts/import-stands.py data/catalog/tvs.json tv-stands.json"""
import json, sys

catalog_path, stands_path = sys.argv[1:]
cat = json.load(open(catalog_path))
stands = json.load(open(stands_path))['skus']
# families whose sets ship with a wall bracket and sell the stand separately
STAND_SOLD_SEPARATELY = {'lg-g6'}

done = unknown = 0
for fam in cat['families']:
    for sku in fam['skus']:
        slug = f"{fam['slug']}-{sku['size']}"
        r = stands.get(slug)
        if not r:
            continue
        if r.get('tv_width_in'):
            sku['widthIn'] = r['tv_width_in']
        t = r.get('stand_type')
        span = r.get('span_in')
        if fam['slug'] in STAND_SOLD_SEPARATELY:
            # the optional stand is a slim center pedestal
            sku['stand'] = {'type': 'pedestal', 'spanIn': span, 'depthIn': r.get('stand_depth_in')}
            sku['standIncluded'] = False
        elif t in ('feet', 'pedestal', 'adjustable'):
            sku['stand'] = {'type': t, 'spanIn': span, 'depthIn': r.get('stand_depth_in')}
            if t == 'adjustable' and r.get('alt_span_in'):
                sku['stand']['altSpanIn'] = r['alt_span_in']
        else:
            # style not confirmed for this size: don't guess
            sku.pop('stand', None)
            unknown += 1
        if r.get('source'):
            sku['standSource'] = r['source']
        done += 1

json.dump(cat, open(catalog_path, 'w'), indent=2, ensure_ascii=False)
open(catalog_path, 'a').write('\n')
print(f'{done} SKUs updated, {unknown} left without a stand style')
