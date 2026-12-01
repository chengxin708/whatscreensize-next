"""One-off: turn research JSON (from the catalog research) into data/catalog/tvs.json.
Usage: python3 -I scripts/import-research.py OUT.json IN1.json [IN2.json ...]
Existing families in OUT are kept unless an input has the same slug."""
import json, re, sys

OVERRIDES = {
    # (brand, family as researched) -> (slug, family token used for matching, display name)
    ('Vizio', 'Mini LED Quantum 4K (VQMxxC)'): ('vizio-quantum-mini-led', 'Quantum', 'Vizio Quantum Mini LED'),
    ('Roku', 'Pro Series (2025)'): ('roku-pro-series', 'Pro Series', 'Roku Pro Series'),
    ('Amazon', 'Omni QLED (2025) / Ember QLED'): ('amazon-omni-qled', 'Omni QLED', 'Amazon Fire TV Omni QLED'),
}
SKIP = {('Insignia', 'F70')}

def slugify(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')

def convert(f):
    key = (f['brand'], f['family'])
    if key in SKIP:
        return None
    slug, token, name = OVERRIDES.get(key, (slugify(f"{f['brand']} {f['family']}"), f['family'], f['display_name']))
    skus = []
    for s in f['skus']:
        if not (42 <= s['size_inches'] <= 100):
            continue
        ids = {k: v for k, v in {
            'bestbuy': s.get('bestbuy_sku'), 'amazon': s.get('amazon_asin'), 'walmart': s.get('walmart_item_id')
        }.items() if v}
        skus.append({'size': s['size_inches'], 'model': s.get('model_number'), 'msrp': s.get('msrp_usd'), **({'ids': ids} if ids else {})})
    return {
        'slug': slug, 'brand': f['brand'], 'family': token, 'name': name, 'year': f['year'], 'tier': f['tier'],
        'panel': f['panel_type'], 'panelDetail': f.get('panel_detail'), 'refreshHz': f.get('native_refresh_hz'),
        'hdmi21': f.get('hdmi21_ports'), 'peakNits': f.get('peak_brightness_nits'), 'zones': f.get('dimming_zones'),
        'dolbyVision': f.get('dolby_vision'), 'hdr10Plus': f.get('hdr10_plus'), 'os': f.get('smart_os'),
        'notes': f.get('notes'), 'sources': f.get('sources', []), 'skus': sorted(skus, key=lambda x: x['size']),
    }

out_path, *inputs = sys.argv[1:]
try:
    existing = {f['slug']: f for f in json.load(open(out_path))['families']}
except FileNotFoundError:
    existing = {}
for p in inputs:
    for f in json.load(open(p))['families']:
        c = convert(f)
        if c:
            existing[c['slug']] = c
brand_order = ['LG', 'Samsung', 'Sony', 'TCL', 'Hisense', 'Roku', 'Vizio', 'Amazon']
tier_order = ['flagship', 'premium', 'mid', 'budget']
fams = sorted(existing.values(), key=lambda f: (brand_order.index(f['brand']) if f['brand'] in brand_order else 99, tier_order.index(f['tier']), -f['year']))
json.dump({'families': fams}, open(out_path, 'w'), indent=2, ensure_ascii=False)
open(out_path, 'a').write('\n')
print(f"{len(fams)} families, {sum(len(f['skus']) for f in fams)} SKUs -> {out_path}")
