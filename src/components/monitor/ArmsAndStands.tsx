'use client';

import { useEffect, useId, useState } from 'react';
import { copyFor, type Lang } from '@/lib/i18n/copy';
import { formatUsd } from '@/lib/pricing/stats';
import { armFit, type ArmFit, type ArmTier, type CompactAccessory } from '@/lib/catalog/accessories';
import type { CompactMonitor } from '@/lib/catalog/monitors';

const TIERS: ArmTier[] = ['good', 'premium', 'ultimate'];
const FIT_TONE: Record<ArmFit, string> = {
  fits: 'bg-deal-soft text-deal',
  adapter: 'bg-[#fff6db] text-[#7a5a00]',
  'too-heavy': 'bg-high-soft text-high',
  'too-light': 'bg-high-soft text-high',
  'too-big': 'bg-high-soft text-high',
  'no-vesa': 'bg-high-soft text-high',
  unknown: '',
};

function Thumb({ item, credit }: { item: CompactAccessory; credit: string }) {
  if (!item.image) return <div className="h-20 w-20 shrink-0 rounded-[6px] bg-[#f1f3f5]" aria-hidden="true" />;
  return (
    <img
      src={item.image.src}
      alt=""
      title={credit}
      loading="lazy"
      className="h-20 w-20 shrink-0 rounded-[6px] bg-white object-contain"
    />
  );
}

function BuyLink({ item, lang }: { item: CompactAccessory; lang: Lang }) {
  const t = copyFor(lang);
  return (
    <span className="flex items-center gap-3">
      <span className="cond num text-[22px] font-[800] leading-none">{formatUsd(item.priceCents)}</span>
      {item.url && item.retailer ? (
        <a href={item.url} target="_blank" rel="sponsored nofollow noopener" data-store={item.retailer} data-item={item.slug} data-kind="accessory" className="link text-[14px]">
          {t.price.viewAt(item.retailer)}
        </a>
      ) : (
        <span className="text-[13px] text-ink-3">{item.priceIsMsrp ? t.model.msrp : ''}</span>
      )}
    </span>
  );
}

/** Arms by tier with a "will it hold my monitor?" check, then a short list of desk stands. */
export function ArmsAndStands({
  lang,
  items,
  monitors,
  defaultSlug,
}: {
  lang: Lang;
  items: CompactAccessory[];
  monitors: CompactMonitor[];
  defaultSlug: string | null;
}) {
  const t = copyFor(lang);
  const selectId = useId();
  const [slug, setSlug] = useState<string | null>(defaultSlug);
  // follow the top pick until the visitor chooses a monitor themselves
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (!touched) setSlug(defaultSlug);
  }, [defaultSlug, touched]);

  const arms = items.filter((i) => i.kind === 'arm');
  const stands = items.filter((i) => i.kind === 'stand');
  if (arms.length === 0 && stands.length === 0) return null;

  const m = monitors.find((x) => x.slug === slug) ?? null;
  const mount = m ? { size: m.size, weightLb: m.weightLb, vesa: m.vesa } : null;
  const lb = (v: number) => (lang === 'zh' ? `${(v / 2.2046).toFixed(1)} 公斤（${v} 磅）` : `${v} lb (${(v / 2.2046).toFixed(1)} kg)`);
  const note = !m
    ? null
    : m.vesa === 'none'
      ? t.acc.noVesaNote(m.name)
      : m.vesa === 'adapter'
        ? t.acc.adapterNote(m.name)
        : m.weightLb == null
          ? t.acc.weightUnknown(m.name)
          : t.acc.weightNote(m.name, lb(m.weightLb), m.vesa ?? '100x100');
  const sorted = [...monitors].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <section className="mt-20" aria-labelledby="arms-title">
      <h2 id="arms-title" className="cond text-[32px] md:text-[40px] font-[800] leading-none">{t.acc.title}</h2>
      <p className="mt-2 text-[17px] text-ink-2 max-w-[64ch]">{t.acc.lede}</p>

      {arms.length > 0 && monitors.length > 0 && (
        <div className="mt-6">
          <label htmlFor={selectId} className="block text-[15px] text-ink-2 mb-2">
            {t.acc.checkLabel}
          </label>
          <select
            id={selectId}
            value={slug ?? ''}
            onChange={(e) => {
              setTouched(true);
              setSlug(e.target.value || null);
            }}
            className="h-11 max-w-full rounded-full px-4 text-[16px] bg-white shadow-[inset_0_0_0_1px_var(--color-line-strong)] focus:outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--color-painter)]"
          >
            {sorted.map((x) => (
              <option key={x.slug} value={x.slug}>
                {x.name}
              </option>
            ))}
          </select>
          {note && <p className="mt-2 text-[15px] text-ink-2">{note}</p>}
        </div>
      )}

      {arms.length > 0 && (
        <div className="mt-8 grid gap-10 lg:grid-cols-3 lg:gap-8">
          {TIERS.map((tier) => {
            const list = arms.filter((a) => a.tier === tier);
            if (list.length === 0) return null;
            return (
              <div key={tier}>
                <h3 className="text-[19px] font-semibold border-b-2 border-ink pb-2">{t.acc.tiers[tier]}</h3>
                <p className="mt-2 text-[14px] text-ink-3">{t.acc.tierWhy[tier]}</p>
                <ul className="mt-3">
                  {list.map((a) => {
                    const fit = mount ? armFit(a, mount) : 'unknown';
                    const details = [
                      a.maxWeightLb != null ? t.acc.holds(a.minWeightLb, a.maxWeightLb) : null,
                      a.maxScreenIn != null ? t.acc.upTo(a.maxScreenIn) : null,
                      a.spring ? t.acc.spring[a.spring] || null : null,
                      a.warrantyYears != null ? t.acc.warranty(a.warrantyYears) : null,
                      a.monitors && a.monitors > 1 ? t.acc.dual : null,
                    ].filter(Boolean);
                    return (
                      <li key={a.slug} className="flex gap-4 py-4 border-b border-line">
                        <Thumb item={a} credit={a.image ? t.acc.imageCredit(a.image.credit) : ''} />
                        <div className="min-w-0">
                          <p className="font-semibold text-[16px] leading-snug">{a.name}</p>
                          <p className="mt-1 text-[14px] text-ink-2">{details.join(lang === 'zh' ? '，' : ', ')}</p>
                          {fit !== 'unknown' && (
                            <p className="mt-1.5">
                              <span className={`rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${FIT_TONE[fit]}`}>{t.acc.fit[fit]}</span>
                            </p>
                          )}
                          <div className="mt-2">
                            <BuyLink item={a} lang={lang} />
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      )}

      {stands.length > 0 && (
        <div className="mt-14">
          <h3 className="text-[19px] font-semibold">{t.acc.standsTitle}</h3>
          <p className="mt-1 text-[15px] text-ink-3 max-w-[64ch]">{t.acc.standsLede}</p>
          <ul className="mt-3 grid gap-x-8 md:grid-cols-2 border-t border-line">
            {stands.map((s) => (
              <li key={s.slug} className="flex gap-4 py-4 border-b border-line">
                <Thumb item={s} credit={s.image ? t.acc.imageCredit(s.image.credit) : ''} />
                <div className="min-w-0">
                  <p className="font-semibold text-[16px] leading-snug">{s.name}</p>
                  <p className="mt-1 text-[14px] text-ink-2">
                    {[s.heightRangeIn != null ? t.acc.height(s.heightRangeIn) : null, s.maxWeightLb != null ? t.acc.load(s.maxWeightLb) : null]
                      .filter(Boolean)
                      .join(lang === 'zh' ? '，' : ', ')}
                  </p>
                  <div className="mt-2">
                    <BuyLink item={s} lang={lang} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
