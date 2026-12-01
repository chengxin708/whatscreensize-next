'use client';

import { RoomScene } from '@/components/measure/RoomScene';
import { WizardFrame, WizardOption, goWizard, useWizardStep } from '@/components/flow/Wizard';
import { copyFor, formatDistance, type Lang } from '@/lib/i18n/copy';
import { DEFAULT_DISTANCE_M } from '@/lib/calculators';
import { useTvFlow } from '@/lib/useFlow';
import { BUDGET_STEPS_USD } from '@/lib/reco/recommend';
import { USE_CASES } from '@/lib/reco/scoring';

/**
 * Phones, coming from the size wizard (#use, #refine): ask what it's for, then budget and
 * brand, one screen each, before the picks. Without a wizard hash the page shows as usual.
 */
export function SizeAsk({ lang, size, brands, children }: { lang: Lang; size: number; brands: string[]; children: React.ReactNode }) {
  const t = copyFor(lang);
  const { flow, update } = useTvFlow();
  const screen = useWizardStep(['use', 'refine'] as const, null);
  const index = screen === 'refine' ? 5 : 4;
  const meters = flow.d ?? DEFAULT_DISTANCE_M;
  const brand = flow.brand && brands.includes(flow.brand) ? flow.brand : null;

  const preview = (
    <RoomScene
      distanceM={meters}
      size={size}
      sizeLabel={`${size}"`}
      placement={flow.place}
      consoleWidthM={flow.stand != null ? flow.stand * 0.0254 : undefined}
      caption={t.scene.caption(formatDistance(meters, flow.u, lang))}
      showCaption={false}
    />
  );
  const common = {
    lang,
    flowTitle: t.app.tvFlow,
    index,
    total: t.wiz.labels.length,
    backLabel: t.wiz.back,
    onBack: () => window.history.back(),
    preview,
  };
  // the picks: drop the wizard hash, keeping the history entry so "back" returns to the last question
  const showPicks = () => goWizard(null);

  return (
    <>
      {screen && (
        <div className="md:hidden">
          {screen === 'use' ? (
            <WizardFrame {...common} title={t.wiz.useTitle} primary={{ label: t.wiz.next, onClick: () => goWizard('refine') }}>
              <div role="radiogroup" aria-label={t.wiz.useTitle} className="grid grid-cols-2 gap-2.5">
                {USE_CASES.map((u) => (
                  <WizardOption
                    key={u}
                    compact
                    selected={flow.use === u}
                    onSelect={() => update({ use: u })}
                    title={t.use[u]}
                    hint={t.wiz.useHint[u]}
                  />
                ))}
              </div>
            </WizardFrame>
          ) : (
            <WizardFrame
              {...common}
              title={t.wiz.refineTitle}
              sub={t.wiz.refineSub}
              primary={{ label: t.wiz.showPicks, onClick: showPicks }}
              secondary={{
                label: t.wiz.skip,
                onClick: () => {
                  update({ budget: null, brand: null });
                  showPicks();
                },
              }}
            >
              <p className="text-[15px] text-ink-2 mb-2">{t.home.budgetLabel}</p>
              <div className="seg" role="group" aria-label={t.home.budgetLabel}>
                <button type="button" aria-pressed={flow.budget === null} onClick={() => update({ budget: null })}>
                  {t.home.budgetAny}
                </button>
                {BUDGET_STEPS_USD.map((b) => (
                  <button key={b} type="button" aria-pressed={flow.budget === b} onClick={() => update({ budget: b })}>
                    {t.home.budgetUpTo(`$${b.toLocaleString('en-US')}`)}
                  </button>
                ))}
              </div>
              <p className="mt-6 text-[15px] text-ink-2 mb-2">{t.flow.brand}</p>
              <div className="seg" role="group" aria-label={t.flow.brand}>
                <button type="button" aria-pressed={brand === null} onClick={() => update({ brand: null })}>
                  {t.flow.allBrands}
                </button>
                {brands.map((b) => (
                  <button key={b} type="button" aria-pressed={brand === b} onClick={() => update({ brand: b })}>
                    {b}
                  </button>
                ))}
              </div>
            </WizardFrame>
          )}
        </div>
      )}
      <div className={screen ? 'max-md:hidden' : ''}>{children}</div>
    </>
  );
}
