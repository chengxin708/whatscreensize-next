// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { pickListing, modelCore, parseUsd, isExcludedTitle, isMultiPack, isUsedTitle, priceIsPlausible, matchStrength, seriesStem } from '../src/match';
import {
  parseAmazonSearch,
  parseAmazonProduct,
  parseWalmartSearch,
  isAmazonCaptcha,
  isAmazonInterstitial,
  isWalmartBlocked,
  bestBuyCardsToListings,
  parsePcRichardSearch,
  parseOfficialOffers,
  findModelLink,
  siblingSizeUrl,
} from '../src/parse';
import { offerFor } from '../src/retailers/official';
import { nextRun, nextRunBy, nextRunOf, zonedToUtc } from '../src/schedule';
import type { Listing, Target } from '../src/types';

const target: Target = {
  slug: 'lg-c5-65',
  modelNumber: 'OLED65C5PUA',
  sizeInches: 65,
  brand: 'LG',
  family: 'C5',
  msrpCents: 269999,
  offers: [],
};

const L = (over: Partial<Listing>): Listing => ({
  itemId: 'x',
  title: '',
  url: 'https://www.amazon.com/dp/x',
  priceCents: 150000,
  listPriceCents: null,
  inStock: true,
  firstParty: null,
  ...over,
});

describe('match helpers', () => {
  it('strips model suffixes', () => {
    expect(modelCore('OLED65C5PUA')).toBe('OLED65C5');
    expect(modelCore('QN65S90FAFXZA')).toBe('QN65S90F');
    expect(modelCore('65QM8K')).toBe('65QM8K');
    expect(modelCore('75MRGB95BUA')).toBe('75MRGB95B');
    expect(modelCore('55QNED75BUA')).toBe('55QNED75B');
    expect(modelCore('K-65XR80M2')).toBe('K65XR80M2');
    expect(modelCore('K-65XR80')).toBe('K65XR80');
  });

  it('parses dollar strings', () => {
    expect(parseUsd('$1,299.99')).toBe(129999);
    expect(parseUsd('Now $899')).toBe(89900);
    expect(parseUsd('')).toBeNull();
  });

  it('excludes bundles, refurbished and accessories', () => {
    expect(isExcludedTitle('LG C5 65" Bundle with 4 YR CPS Protection')).toBe(true);
    expect(isExcludedTitle('Renewed LG OLED65C5PUA')).toBe(true);
    expect(isExcludedTitle('LG 65" C5 Series 4K OLED evo')).toBe(false);
    expect(isExcludedTitle('600D Outdoor TV Cover for Sony K-65XR70M2')).toBe(true);
    expect(isExcludedTitle('Heavy Duty Wall Mount Bracket for BRAVIA 7 II K-65XR70M2')).toBe(true);
    expect(isExcludedTitle('Hisense 65QD7QF Mini-LED 4K Fire TV AX3100Q 3.1Ch Sound Bar with Wireless Subwoofer')).toBe(true);
    expect(isExcludedTitle('Sony 65" BRAVIA 7 II True RGB Google TV K-65XR70M2 (2026)')).toBe(false);
    expect(isExcludedTitle('ASUS ROG Swift 27" OLED Gaming Monitor PG27UCDM, 240Hz, DisplayPort 2.1')).toBe(false);
  });

  it('rejects prices far from MSRP', () => {
    expect(priceIsPlausible(2999, 269999)).toBe(false);
    expect(priceIsPlausible(500000, 269999)).toBe(false);
    expect(priceIsPlausible(129999, 269999)).toBe(true);
    expect(priceIsPlausible(129999, null)).toBe(true);
    // no MSRP: a $90 "TV" at 65 inches is a wall mount
    expect(priceIsPlausible(8999, null, 65)).toBe(false);
    expect(priceIsPlausible(22999, null, 43)).toBe(true);
    // accessories have no size: a $40 arm is real, but not at a tenth of its list price
    expect(priceIsPlausible(3999, 3999)).toBe(true);
    expect(priceIsPlausible(1999, 2159)).toBe(true);
    expect(priceIsPlausible(999, 21900)).toBe(false);
  });

  it('matches by model number or by family + size', () => {
    expect(matchStrength(L({ title: 'LG OLED65C5PUA 65" TV' }), target)).toBe('model');
    expect(matchStrength(L({ title: 'LG - 65" Class C5 Series OLED evo 4K' }), target)).toBe('family');
    expect(matchStrength(L({ title: 'LG - 55" Class C5 Series OLED evo 4K' }), target)).toBeNull();
    expect(matchStrength(L({ title: 'LG - 65" Class C55 Series' }), target)).toBeNull();
    const bravia8 = { ...target, modelNumber: 'K-65XR80', family: 'Bravia 8' };
    expect(matchStrength(L({ title: 'Sony - 65" Class BRAVIA 8 II OLED' }), bravia8)).toBeNull();
    expect(matchStrength(L({ title: 'Sony - 65" Class BRAVIA 8 OLED' }), bravia8)).toBe('family');
    const bravia8ii = { ...target, modelNumber: 'K-65XR80M2', family: 'Bravia 8 II' };
    expect(matchStrength(L({ title: 'Sony - 65" Class BRAVIA 8 II OLED' }), bravia8ii)).toBe('family');
  });
});

describe('pickListing', () => {
  it('prefers model match, then first-party, then page order', () => {
    const picked = pickListing(
      [
        L({ itemId: 'bundle', title: 'LG OLED65C5PUA Bundle with mount' }),
        L({ itemId: 'family-1p', title: 'LG 65" Class C5 Series', firstParty: true }),
        L({ itemId: 'model-3p', title: 'LG OLED65C5PUA 65 inch', firstParty: false }),
        L({ itemId: 'model-1p', title: 'LG OLED65C5PUA 65 inch', firstParty: true }),
      ],
      target
    );
    expect(picked?.itemId).toBe('model-1p');
  });

  it('returns null when nothing matches', () => {
    expect(pickListing([L({ title: 'Samsung 65" S90F' })], target)).toBeNull();
  });
});

describe('Amazon parsing', () => {
  const search = `
    <div data-asin="B0AAAAAAAA" data-index="1" data-component-type="s-search-result" class="s-result-item">
      <h2 aria-label="Sponsored Ad - LG 65-Inch Class OLED evo C5 Series OLED65C5PUA"><span>x</span></h2>
      <span class="a-price" data-a-size="xl"><span class="a-offscreen">$1,299.99</span></span>
      <span class="a-price a-text-price" data-a-strike="true"><span class="a-offscreen">$2,699.99</span></span>
    </div>
    <div data-asin="B0BBBBBBBB" data-component-type="s-search-result">
      <h2><span>LG C5 65 Bundle</span></h2>
    </div>`;

  it('reads search results', () => {
    const r = parseAmazonSearch(search);
    expect(r).toHaveLength(2);
    expect(r[0]).toMatchObject({
      itemId: 'B0AAAAAAAA',
      title: 'LG 65-Inch Class OLED evo C5 Series OLED65C5PUA',
      priceCents: 129999,
      listPriceCents: 269999,
    });
    expect(r[1].priceCents).toBeNull();
  });

  it('reads a product page', () => {
    const html = `
      <span id="productTitle" class="a-size-large">  LG 65 inch Class OLED evo AI C5 4K Smart TV  </span>
      <div id="corePriceDisplay_desktop_feature_div"><span class="a-offscreen">$1,399.00</span></div>
      <span>List Price:</span><span class="a-price a-text-price"><span class="a-offscreen">$2,699.99</span></span>
      <div id="availability" class="a-section"><span>In Stock</span></div>
      <div>Sold by</div><div><span class="a-size-small">Amazon.com</span></div>`;
    expect(parseAmazonProduct(html, 'B0AAAAAAAA')).toMatchObject({
      priceCents: 139900,
      listPriceCents: 269999,
      inStock: true,
      firstParty: true,
    });
  });

  it('detects the captcha page', () => {
    expect(isAmazonCaptcha('<form action="/errors/validateCaptcha">')).toBe(true);
    expect(isAmazonCaptcha('<html>ok</html>')).toBe(false);
  });
});

describe('Walmart parsing', () => {
  const data = {
    props: {
      pageProps: {
        initialData: {
          searchResult: {
            itemStacks: [
              {
                items: [
                  {
                    usItemId: '111',
                    name: 'LG 65&quot; C5 Series OLED65C5PUA',
                    price: 1180,
                    priceInfo: { wasPrice: '$1,499.99' },
                    sellerName: 'Walmart.com',
                    canonicalUrl: '/ip/LG-C5/111?classType=REGULAR',
                    availabilityStatusV2: { value: 'IN_STOCK' },
                  },
                  { usItemId: '222', name: 'Other', price: 99, sellerName: 'Shop', availabilityStatusV2: { value: 'OUT_OF_STOCK' } },
                ],
              },
            ],
          },
        },
      },
    },
  };
  const html = `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify(data)}</script>`;

  it('reads items from __NEXT_DATA__', () => {
    const r = parseWalmartSearch(html);
    expect(r).toHaveLength(2);
    expect(r[0]).toMatchObject({
      itemId: '111',
      title: 'LG 65" C5 Series OLED65C5PUA',
      url: 'https://www.walmart.com/ip/LG-C5/111',
      priceCents: 118000,
      listPriceCents: 149999,
      inStock: true,
      firstParty: true,
    });
    expect(r[1].inStock).toBe(false);
  });

  it('detects the bot wall', () => {
    expect(isWalmartBlocked('<title>Robot or human?</title>')).toBe(true);
    expect(parseWalmartSearch('<html></html>')).toEqual([]);
  });
});

describe('Best Buy cards', () => {
  it('drops combo packages and reads prices + stock', () => {
    const r = bestBuyCardsToListings([
      {
        href: 'https://www.bestbuy.com/product/lg-65-class-c5/JJ8VPZTRG6',
        title: 'LG - 65" Class C5 Series OLED evo AI 4K UHD Smart webOS TV (2025)',
        customerPrice: '$1,299.99',
        regularPrice: 'Was $2,699.99',
        buttonText: 'Add to Cart',
      },
      {
        href: 'https://www.bestbuy.com/site/combo/all-flat-screen-tvs/9f5f8e43',
        title: 'Package - LG - 65" Class C5',
        customerPrice: null,
        regularPrice: null,
        buttonText: null,
      },
    ]);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ itemId: 'JJ8VPZTRG6', priceCents: 129999, listPriceCents: 269999, inStock: true });
    expect(pickListing(r, target)?.itemId).toBe('JJ8VPZTRG6');
  });
});

describe('schedule', () => {
  it('converts New York wall time across DST', () => {
    expect(zonedToUtc(2026, 7, 1, 6, 15, 'America/New_York').toISOString()).toBe('2026-07-01T10:15:00.000Z');
    expect(zonedToUtc(2026, 12, 1, 6, 15, 'America/New_York').toISOString()).toBe('2026-12-01T11:15:00.000Z');
  });

  it('schedules today if the time is still ahead, otherwise tomorrow', () => {
    const before = new Date('2026-12-01T10:00:00Z'); // 05:00 NY
    expect(nextRun(before, '06:15', 'America/New_York', 0).toISOString()).toBe('2026-12-01T11:15:00.000Z');
    const after = new Date('2026-12-01T12:00:00Z'); // 07:00 NY
    expect(nextRun(after, '06:15', 'America/New_York', 0).toISOString()).toBe('2026-12-02T11:15:00.000Z');
  });

  it('picks the next of several daily times', () => {
    const t = '06:15,12:15,18:15';
    // 07:00 NY → 12:15 NY today
    expect(nextRunOf(new Date('2026-12-01T12:00:00Z'), t, 'America/New_York', 0).toISOString()).toBe('2026-12-01T17:15:00.000Z');
    // 19:00 NY → 06:15 NY tomorrow
    expect(nextRunOf(new Date('2026-12-02T00:00:00Z'), t, 'America/New_York', 0).toISOString()).toBe('2026-12-02T11:15:00.000Z');
    expect(() => nextRunOf(new Date(), 'soon', 'America/New_York')).toThrow();
  });

  it('adds jitter', () => {
    const at = nextRun(new Date('2026-12-01T10:00:00Z'), '06:15', 'America/New_York', 40, () => 0.5);
    expect(at.toISOString()).toBe('2026-12-01T11:35:00.000Z');
  });
});

describe('accessories', () => {
  const arm: Target = { kind: 'accessory', slug: 'ergotron-lx', modelNumber: '45-241-026', sizeInches: 0, brand: 'Ergotron', family: '45-241-026', msrpCents: 18900, offers: [] };
  it('keeps mounts and brackets, drops used units', () => {
    expect(isExcludedTitle('Ergotron LX Desk Monitor Arm Mount 45-241-026', 'accessory')).toBe(false);
    expect(isExcludedTitle('Ergotron LX Monitor Arm (Renewed)', 'accessory')).toBe(true);
  });
  it('needs brand and model number', () => {
    expect(matchStrength(L({ title: 'Ergotron – LX Single Monitor Arm 45-241-026, VESA Desk Mount' }), arm)).toBe('model');
    expect(matchStrength(L({ title: 'Generic arm compatible with 45-241-026' }), arm)).toBeNull();
  });
});

describe('Best Buy lists Hisense by series and year', () => {
  const u8: Target = {
    slug: 'hisense-u8qg-55',
    modelNumber: '55U8QG',
    sizeInches: 55,
    brand: 'Hisense',
    family: 'U8QG',
    year: 2025,
    msrpCents: 149999,
    offers: [],
  };
  const card = (title: string, priceCents = 119999): Listing => ({
    itemId: 'J3Z9Z42YK9',
    title,
    url: 'https://www.bestbuy.com/product/x/J3Z9Z42YK9',
    priceCents,
    listPriceCents: null,
    inStock: true,
    firstParty: true,
  });

  it('reads the series from the family', () => {
    expect(seriesStem('Hisense', 'U8QG')).toBe('U8');
    expect(seriesStem('Hisense', 'QD7QF')).toBe('QD7');
    expect(seriesStem('Hisense', 'UR9')).toBeNull();
    expect(seriesStem('TCL', 'QM6K')).toBeNull();
  });

  it('matches the same series, size and year', () => {
    expect(matchStrength(card('Hisense - 55" Class U8 Series MiniLED QLED UHD 4K HDR Smart Google TV (2025)'), u8)).toBe('family');
  });

  it('rejects another year, another series, another size and another brand', () => {
    expect(matchStrength(card('Hisense - 55" Class U8 Series Mini-LED QLED 4K UHD Smart Google TV (2024)'), u8)).toBeNull();
    expect(matchStrength(card('Hisense - 55" Class U7 Series MiniLED QLED UHD 4K HDR Smart Google TV (2025)'), u8)).toBeNull();
    expect(matchStrength(card('Hisense - 65" Class U8 Series MiniLED QLED UHD 4K HDR Smart Google TV (2025)'), u8)).toBeNull();
    expect(matchStrength(card('TCL - 55" QM6K Series 4K UHD HDR QD Mini LED Smart TV with Google TV with Gemini (2025)'), u8)).toBeNull();
    // without a year in the catalog there is nothing to tell generations apart
    expect(matchStrength(card('Hisense - 55" Class U8 Series MiniLED QLED UHD 4K HDR Smart Google TV (2025)'), { ...u8, year: undefined })).toBeNull();
  });

  it('picks it out of the other TVs Best Buy shows under a model search', () => {
    const picked = pickListing(
      [
        card('TCL - 55" QM6K Series 4K UHD HDR QD Mini LED Smart TV with Google TV with Gemini (2025)', 49999),
        card('Hisense - 55" Class U8 Series MiniLED QLED UHD 4K HDR Smart Google TV (2025)'),
      ],
      u8
    );
    expect(picked?.title).toContain('U8 Series');
  });
});

describe('Amazon search check page', () => {
  it('is recognised, and a real results page is not', () => {
    const check = `<html><head><meta http-equiv="refresh" content="5; URL='/s?k=75QD7QF&bm-verify=AAQAAAAO'" /></head><body><script>xhr.open("POST", "/_sec/verify?provider=interstitial", false);</script></body></html>`;
    expect(isAmazonInterstitial(check)).toBe(true);
    expect(isAmazonCaptcha(check)).toBe(false);
    expect(isAmazonInterstitial('<div data-component-type="s-search-result" data-asin="B0TEST"></div>'.repeat(400))).toBe(false);
  });
});

describe('Best Buy open-box cards and marketplace bundles', () => {
  const s90h: Target = {
    slug: 'samsung-s90h-65',
    modelNumber: 'QN65S90HAEXZA',
    sizeInches: 65,
    brand: 'Samsung',
    family: 'S90H',
    year: 2026,
    msrpCents: 269999,
    offers: [],
  };

  it('does not take the open-box price of a TV whose new units are gone', () => {
    const [l] = bestBuyCardsToListings([
      {
        href: 'https://www.bestbuy.com/product/samsung-65-class-s90h-oled-4k-glare-free-tv-with-samsungvisionai-2026/JJGRF3QG5V/sku/6671584/openbox?condition=fair',
        title: 'Samsung - 65" Class S90H OLED 4K Glare-Free TV with SamsungVisionAI (2026)',
        customerPrice: '$1,368.99',
        regularPrice: null,
        buttonText: 'Shop Open-Box',
      },
    ]);
    expect(l.priceCents).toBeNull();
    expect(l.inStock).toBe(false);
    expect(l.url).toBe('https://www.bestbuy.com/product/samsung-65-class-s90h-oled-4k-glare-free-tv-with-samsungvisionai-2026/JJGRF3QG5V/sku/6671584');
    expect(pickListing([l], s90h)).toBeNull();
  });

  it('rejects a TV sold together with a cable, a mount or a plan', () => {
    for (const title of [
      'Samsung - QN65S90HA 65" OLED TV with a WireLogic 4K-8K-10K HDMI Cable (2026)',
      'Samsung - QN75QN80HA 75" QLED TV with WireLogic 4K-8K-10K HDMI Cable (2026)',
      'Samsung - QN55S90HAEXZA OLED Smart TV with a Walts Fixed Mount 43"-90" Mount and Amber 6-Outlet Surge Surge Protector (2026)',
      'Samsung - QN65QN70HAFXZA 65 Inch Neo QLED Smart TV with 2 Year Amber Protection Plan (2026)',
      'Bundle - Samsung - 55" S90H OLED 4K UHD AI Smart TV 2026 + 4-Year Accident & Burn-In Protection Package',
    ]) {
      expect(isExcludedTitle(title), title).toBe(true);
    }
  });

  it('keeps ordinary titles that say "with"', () => {
    for (const title of [
      'Samsung - 65" Class S90H OLED 4K Glare-Free TV with SamsungVisionAI (2026)',
      'TCL - 55" QM6K Series 4K UHD HDR QD Mini LED Smart TV with Google TV with Gemini (2025)',
      'Hisense 65" U7 Mini-LED ULED 4K UHD Smart Google TV (65U7SG, 2026 NEW) - Hi-QLED, Native 165Hz, with Alexa Compatibility',
      'ASUS VA27EHF 27 Inch 1080P FHD 100Hz IPS Computer Monitor, HDMI, VESA Mount',
      'INSIGNIA 75-inch Class QF Series LED 4K UHD QLED Smart Fire TV with Alexa Voice Remote (NS75-UQFL26)',
      'Dell 27 Plus 4K Monitor - S2725QS - 27-inch 4K (3840 x 2160) 120Hz 16:9 Display, IPS Panel, with Height Adjustable Stand',
    ]) {
      expect(isExcludedTitle(title), title).toBe(false);
    }
  });
});

describe('P.C. Richard search results', () => {
  const tile = (pid: string, name: string, sale: string, list?: string) => `
    <div class="product" data-pid="${pid}">
      <div class="product-tile product-details" data-pid="${pid}" data-master="M-1" data-brand="LG" data-placement="search_plp">
        <div class="image-container"><a href="https://www.pcrichard.com/x/${pid}.html"><img alt="${name} | ${pid}" /></a></div>
        <div class="tile-body">
          <div class="pdp-link "><h3> <a class="link " href="https://www.pcrichard.com/x/${pid}.html" title="${name}"> ${name} </a> </h3></div>
          <div class="price-wrap-tile "><div class="price " tabindex="0">
            <span class="sales"> <span class="value" content="${sale}"> <span class="sr-only">Price reduced to</span> $${sale} </span> </span>
            ${list ? `<del><span class="value" content="${list}"> <span class="sr-only">Price reduced from</span> <span class=" formatted-price strike-through"> $${list} </span></span></del>` : ''}
          </div></div>
          <button class="add-to-cart btn">Add to Cart</button>
        </div>
      </div>
    </div>`;
  const html = `<html><body>${tile('OLED65C6', 'LG - 65&quot; Class C6 Series OLED evo AI 4K UHD Smart webOS TV', '1349.99', '1599.99')}${tile('OLED65G6W', 'LG - 65&quot; Class G6 Series OLED evo AI 4K UHD Smart webOS TV', '2299.99')}</body></html>`;

  it('reads each product with its price, list price and the store’s model code', () => {
    const [c6, g6] = parsePcRichardSearch(html);
    expect(c6).toMatchObject({
      itemId: 'OLED65C6',
      url: 'https://www.pcrichard.com/x/OLED65C6.html',
      priceCents: 134999,
      listPriceCents: 159999,
      inStock: true,
    });
    expect(c6.title).toBe('LG - 65" Class C6 Series OLED evo AI 4K UHD Smart webOS TV | OLED65C6');
    expect(g6.priceCents).toBe(229999);
    expect(g6.listPriceCents).toBeNull();
  });

  it('matches our model number against the store’s shorter code', () => {
    const picked = pickListing(parsePcRichardSearch(html), { ...target, slug: 'lg-c6-65', modelNumber: 'OLED65C6PUA', family: 'C6', msrpCents: 269999 });
    expect(picked?.itemId).toBe('OLED65C6');
  });

  it('returns nothing for a page without products', () => {
    expect(parsePcRichardSearch('<html><body>No results</body></html>')).toEqual([]);
  });
});

describe('a maker’s own site', () => {
  const ld = (data: unknown) => `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
  const lgPage =
    '<html><head>' +
    ld({ '@type': 'Product', name: 'LG 65" C6', sku: 'OLED65C6PUA', offers: { '@type': 'Offer', price: '1399.99', priceCurrency: 'USD', availability: 'https://schema.org/InStock' } }) +
    ld({
      '@type': 'ProductGroup',
      name: 'LG C6',
      hasVariant: [
        { '@type': 'Product', sku: 'OLED55C6PUA', offers: [{ price: 1199.99, availability: 'http://schema.org/OutOfStock' }] },
        { '@type': 'Product', mpn: 'OLED48C6PUA', offers: { lowPrice: '999.99' } },
      ],
    }) +
    '<script type="application/ld+json">{ this is not json</script>' +
    '</head><body><a href="/us/tvs/lg-oled42c6pua-oled-4k-tv">42"</a><img src="/img/oled42c6pua.png"></body></html>';

  it('reads every model’s price from the structured data, and survives a broken block', () => {
    expect(parseOfficialOffers(lgPage)).toEqual([
      { sku: 'OLED65C6PUA', name: 'LG 65" C6', priceCents: 139999, inStock: true },
      { sku: 'OLED55C6PUA', name: 'LG C6', priceCents: 119999, inStock: false },
      { sku: 'OLED48C6PUA', name: 'LG C6', priceCents: 99999, inStock: null },
    ]);
    expect(parseOfficialOffers('<html>no data</html>')).toEqual([]);
  });

  it('takes the price of exactly this model, not a sibling size', () => {
    const offers = parseOfficialOffers(lgPage);
    expect(offerFor(offers, 'OLED65C6PUA')?.priceCents).toBe(139999);
    expect(offerFor(offers, 'OLED48C6PUA')?.priceCents).toBe(99999);
    expect(offerFor(offers, 'OLED77C6PUA')).toBeNull();
    // Sony lists k65xr80m2 where we have K65XR80M2
    expect(offerFor([{ sku: 'k65xr80m2', name: 'x', priceCents: 219999, inStock: null }], 'K65XR80M2')?.priceCents).toBe(219999);
  });

  it('finds the link to another size’s page by its model number, ignoring images', () => {
    const base = 'https://www.lg.com/us/tvs/lg-oled65c6pua-oled-4k-tv';
    expect(findModelLink(lgPage, base, 'OLED42C6PUA')).toBe('https://www.lg.com/us/tvs/lg-oled42c6pua-oled-4k-tv');
    expect(findModelLink(lgPage, base, 'OLED83C6PUA')).toBeNull();
    // a size picker built by script: the address is in the page's data, not in a link
    const data = '<script>window.__d={"sizes":[{"url":"\\/us\\/tvs\\/oled-tv\\/55-inch-oled-4k-tv-s90h-sku-qn55s90haexza\\/"}]}</script>';
    expect(findModelLink(data, 'https://www.samsung.com/us/tvs/oled-tv/65-inch-oled-4k-tv-s90h-sku-qn65s90haexza/', 'QN55S90HAEXZA')).toBe(
      'https://www.samsung.com/us/tvs/oled-tv/55-inch-oled-4k-tv-s90h-sku-qn55s90haexza/'
    );
  });

  it('works out another size’s address from this one', () => {
    expect(siblingSizeUrl('https://www.samsung.com/us/tvs/oled-tv/65-inch-oled-4k-tv-s90h-sku-qn65s90haexza/', 'QN55S90HAEXZA', 55)).toBe(
      'https://www.samsung.com/us/tvs/oled-tv/55-inch-oled-4k-tv-s90h-sku-qn55s90haexza/'
    );
    expect(siblingSizeUrl('https://electronics.sony.com/tv-video/televisions/all-tvs/p/k65xr80m2', 'K55XR80M2', 55)).toBe(
      'https://electronics.sony.com/tv-video/televisions/all-tvs/p/k55xr80m2'
    );
    // the page already is this size, or the address has no model in it
    expect(siblingSizeUrl('https://electronics.sony.com/tv-video/televisions/all-tvs/p/k65xr80m2', 'K65XR80M2', 65)).toBeNull();
    expect(siblingSizeUrl('https://us.tcl.com/products/qm7l-series', '65QM7L', 65)).toBeNull();
  });
});

describe('nextRunBy', () => {
  const times = '06:15,12:15,18:15';
  const tz = 'America/New_York';

  it('is the next scheduled time plus the longest jitter and four hours for the run', () => {
    // 08:21 in New York: the next run starts 12:15–12:55 and has until 16:55
    expect(nextRunBy(new Date('2026-12-07T13:21:00Z'), times, tz, 40).toISOString()).toBe('2026-12-07T21:55:00.000Z');
  });

  it("points at tomorrow morning after the day's last run", () => {
    // 20:31 in New York → 06:15 + 40 min + 4 h the next day
    expect(nextRunBy(new Date('2026-12-08T01:31:00Z'), times, tz, 40).toISOString()).toBe('2026-12-08T15:55:00.000Z');
  });
});

describe('multi-packs', () => {
  const hp: Target = { kind: 'monitor', slug: 'hp-527pu', modelNumber: '527pu', sizeInches: 27, brand: 'HP', family: '527pu', msrpCents: null, offers: [] };
  const hpListing = (title: string, priceCents: number): Listing => ({
    itemId: title,
    title,
    url: 'https://www.bestbuy.com/x',
    priceCents,
    listPriceCents: null,
    inStock: true,
    firstParty: true,
  });
  // the real Best Buy titles
  const twoPack =
    'HP - Series 5 Pro 527pu 27" QHD IPS Monitor With 5ms Response Time, Pivot, HDMI, Displayport & DKZ (9E0G5AA#ABA) 2 Pack - Black/Silver';
  const single =
    'HP - Series 5 Pro 527pu 27" QHD IPS Monitor With 5ms Response Time, Flicker Free, HDMI, Displayport & DKZ (9E0G5AA#ABA) - Black/Silver';

  it.each([
    twoPack,
    'HP 527pu 27" Monitor (2-Pack)',
    'HP 527pu 27" Monitor, 2PK',
    'HP 527pu 27" Monitor (2) Pack',
    'HP 527pu 27" Monitor Two-Pack',
    'HP 527pu 27" Monitor Twin Pack',
    'HP 527pu 27" Monitor Dual-Pack',
    'HP 527pu 27" Monitor, Pack of 2',
    'HP 527pu 27" Monitor, Pack of Two',
    'HP 527pu 27" Monitor Bundle of 2',
    'HP 527pu 27" Monitor Set of 2',
    'HP 527pu 27" Monitor 10-Pack',
    'HP 527pu 27" Monitor Multi-Pack',
  ])('is one: %s', (title) => {
    expect(isMultiPack(title)).toBe(true);
    expect(isExcludedTitle(title, 'monitor')).toBe(true);
    expect(isExcludedTitle(title, 'accessory')).toBe(true); // two arms are not the price of one either
  });

  it.each([
    single,
    'Hisense 65U8QG 65" 4K UHD Mini-LED LCD TVs Television Type, 1 Pack', // a real Walmart title
    'HP 527pu 27" Monitor, Pack of 1',
    'HP 527pu Monitor 27 Pack of 1',
    'HP 527pu 27" Monitor Gen 2 Pack of 1',
    'HP 527pu 27" Monitor Single Pack',
    'Portable 16" Monitor with Battery Pack',
    'Portable 16" Monitor, Fits Any Backpack',
    'Monitor 27" with HDMI 2.1 Pack-in Cable',
    'Samsung 43" Monitor with Gaming Hub V2 Pack',
    'LG 27" Monitor 3840 x 2160, 2 x HDMI, 2 USB-C',
    'HUANUO Dual Monitor Arm for 2 Monitors',
    'VIVO Dual Monitor Stand, Set of Clamps',
  ])('is not one: %s', (title) => {
    expect(isMultiPack(title)).toBe(false);
  });

  it('takes the single monitor when the 2-pack is listed first', () => {
    expect(pickListing([hpListing(twoPack, 80999), hpListing(single, 40999)], hp)?.priceCents).toBe(40999);
  });

  it('takes nothing when the store only lists the 2-pack', () => {
    expect(pickListing([hpListing(twoPack, 80999)], hp)).toBeNull();
  });
});

describe('refurbished and used units', () => {
  it.each([
    // real Walmart titles
    'Restored SONY K65XR90M2 TVs',
    'Restored BenQ PD2730S 27" IPS 5K UHD (5120 x 2880) Designer Monitor, 60 Hz, 5 ms, Thunderbolt 4 (90W) Integrated USB Hub & Stereo Speakers',
    'Restored Ergotron Desk Mount for Monitor Curved Screen Display Matte Black 45475224',
    'Restored Hisense 75" U7 Mini-LED ULED 4K UHD Smart Google TV (75U7SG, 2026 Model)',
    'LG OLED65C5PUA 65" TV (Restored)',
    'LG 65" C5 OLED TV - Factory Restored',
    'LG 65" C5 OLED TV (Renewed)',
    'Renewed LG OLED65C5PUA',
    'Samsung Certified Re-Newed 65" S90H',
    'LG 65" C5 OLED TV Refurbished',
    'LG 65" C5 OLED TV, Seller Refurb',
    'LG 65" C5 OLED TV Open Box',
    'LG 65" C5 OLED TV (Open-Box)',
    'LG 65" C5 OLED TV Pre-Owned',
    'Preowned LG 65" C5 OLED TV',
    'Used LG 65" C5 OLED TV',
    'LG 65" C5 OLED TV - Used - Very Good',
    'LG 65" C5 OLED TV, Used',
  ])('is one: %s', (title) => {
    expect(isUsedTitle(title)).toBe(true);
    for (const kind of ['tv', 'monitor', 'accessory'] as const) expect(isExcludedTitle(title, kind)).toBe(true);
  });

  it.each([
    'Hisense 55-inch Class U8 Series Mini-LED QLED 4K UHD Google Smart TV (55U8QG, 2025 Model)',
    'LG - 75" Class MRGB95 Micro RGB evo AI 4K Smart webOS TV with Triple 100% Color Coverage Certified (2026)',
    'Samsung 43" Smart Monitor, Can Be Used as a TV',
    'Dell 27" Monitor, Used for Gaming and Office Work',
    'Samsung 65" TV, AI Upscaling with Restored Details',
    'LG 65" C5 OLED TV, Brand New, Not Refurbished',
    'LG 65" C5 OLED TV, New, Never Used',
    'HUANUO Monitor Arm, Easy-Open Box',
  ])('is not one: %s', (title) => {
    expect(isUsedTitle(title)).toBe(false);
    expect(isExcludedTitle(title, 'monitor')).toBe(false);
  });

  const u8: Target = {
    slug: 'hisense-u8qg-55',
    modelNumber: '55U8QG',
    sizeInches: 55,
    brand: 'Hisense',
    family: 'U8QG',
    year: 2025,
    msrpCents: 149999,
    offers: [],
  };
  const restored = L({ title: 'Restored Hisense 55" Class U8 Series Mini-LED (55U8QG, 2025 Model)', priceCents: 59995, firstParty: true });
  const fresh = L({ title: 'Hisense 55-inch Class U8 Series Mini-LED (55U8QG, 2025 Model)', priceCents: 69799 });

  it('takes the new unit when a cheaper restored one is listed first', () => {
    expect(pickListing([restored, fresh], u8)?.priceCents).toBe(69799);
    expect(pickListing([restored], u8)).toBeNull();
  });

  it('refuses a listing it already knows once the title turns to "Restored"', () => {
    expect(matchStrength(fresh, u8)).toBe('model');
    expect(matchStrength(restored, u8)).toBeNull();
  });

  it('skips the refurbished offer on a maker’s own page', () => {
    const html = `<script type="application/ld+json">${JSON.stringify([
      {
        name: 'OLED65C5PUA',
        sku: 'OLED65C5PUA',
        offers: [
          { price: 899, availability: 'https://schema.org/InStock', itemCondition: 'https://schema.org/RefurbishedCondition' },
          { price: 1399, availability: 'https://schema.org/InStock', itemCondition: 'https://schema.org/NewCondition' },
        ],
      },
      { name: 'OLED65C5PUA (Certified Refurbished)', sku: 'OLED65C5PUA', offers: { price: 799, availability: 'https://schema.org/InStock' } },
    ])}</script>`;
    expect(offerFor(parseOfficialOffers(html), 'OLED65C5PUA')?.priceCents).toBe(139900);
  });
});
