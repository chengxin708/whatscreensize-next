"""One-off: turn monitor research JSON into data/catalog/monitors.json.
Usage: python3 -I scripts/import-monitors.py OUT.json IN1.json [IN2.json ...]
Existing monitors in OUT are kept unless an input has the same slug."""
import json, re, sys

def slugify(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')

# readable URLs for monitors whose model field is a long part number
SLUG_OVERRIDES = {
    'MFEX4LL/A': 'apple-studio-display-2026',
    'LS27C900PANXZA': 'samsung-viewfinity-s9-27',
    'LS40H850TANXZA': 'samsung-viewfinity-s8-40',
    'LS43FM702UNXZA': 'samsung-smart-monitor-m7-43',
    'LS27FG602SNXZA': 'samsung-odyssey-oled-g6-27',
    'LS27HG802SNXZA': 'samsung-odyssey-oled-g8-27',
    'LS27FG502ENXZA': 'samsung-odyssey-g5-27',
    'LS32HG802SNXZA': 'samsung-odyssey-oled-g8-32',
    'SDM-27Q102/B': 'sony-inzone-m10s-ii',
}

def convert(m):
    if not m.get('model') or not m.get('resolution') or not m.get('size_inches'):
        return None
    ids = {k: v for k, v in {
        'bestbuy': m.get('bestbuy_sku'), 'amazon': m.get('amazon_asin'), 'walmart': m.get('walmart_item_id')
    }.items() if v}
    out = {
        'slug': SLUG_OVERRIDES.get(m['model']) or slugify(f"{m['brand']} {m['model']}"),
        'brand': m['brand'], 'model': m['model'], 'name': m.get('name') or f"{m['brand']} {m['model']}",
        'year': m.get('year'), 'tier': m.get('tier') or 'mid',
        'size': m['size_inches'], 'aspect': m.get('aspect') or '16:9',
        'resolution': m['resolution'].replace(' ', '').replace('×', 'x'),
        'panel': m.get('panel') or 'IPS', 'refreshHz': m.get('refresh_hz'), 'curved': m.get('curved'),
        'peakNits': m.get('peak_brightness_nits'), 'hdrCert': m.get('hdr_cert'),
        'usbcW': m.get('usb_c_power_w'), 'dp': m.get('dp_version'), 'hdmi21': m.get('hdmi21'), 'kvm': m.get('kvm'),
        'p3': m.get('color_dci_p3_pct'), 'msrp': m.get('msrp_usd'),
        'notes': m.get('notes'), 'sources': m.get('sources', []),
    }
    if ids:
        out['ids'] = ids
    return out

out_path, *inputs = sys.argv[1:]
try:
    existing = {m['slug']: m for m in json.load(open(out_path))['monitors']}
except FileNotFoundError:
    existing = {}
skipped = []
for p in inputs:
    for m in json.load(open(p))['monitors']:
        c = convert(m)
        if c:
            existing[c['slug']] = c
        else:
            skipped.append(m.get('name') or m.get('model'))
mons = sorted(existing.values(), key=lambda m: (m['size'], m['brand'], m['model']))
json.dump({'monitors': mons}, open(out_path, 'w'), indent=2, ensure_ascii=False)
open(out_path, 'a').write('\n')
print(f"{len(mons)} monitors -> {out_path}" + (f"; skipped (missing model/size/resolution): {skipped}" if skipped else ''))
