'use client';

import { useMemo, useState } from 'react';
import { PickRow, type PickKind } from './PickRow';
import { copyFor, type Lang } from '@/lib/i18n/copy';
import { BUDGET_STEPS_USD, picksFor, type CompactTV } from '@/lib/reco/recommend';
import { USE_CASES, type UseCase } from '@/lib/reco/scoring';
import { standFit } from '@/lib/reco/standFit';

interface Controlled {
  use: UseCase;
  setUse: (u: UseCase) => void;
  budget: number | null;
  setBudget: (b: number | null) => void;
  /** the visitor's stand width, when they put the TV on a stand */
  standIn?: number | null;
  previewSlug?: string | null;
  onPreview?: (slug: string) => void;
}

/** Use-case + budget choice and the three picks. Controlled by the home page, self-managed elsewhere. */
export function PicksPanel({
  lang,
  tvs,
  loading = false,
  control,
}: {
  lang: Lang;
  tvs: CompactTV[] | undefined;
  loading?: boolean;
  control?: Controlled;
}) {
  const t = copyFor(lang);
  const [ownUse, setOwnUse] = useState<UseCase>('everyday');
  const [ownBudget, setOwnBudget] = useState<number | null>(null);
  const use = control?.use ?? ownUse;
  const setUse = control?.setUse ?? setOwnUse;
  const budget = control ? control.budget : ownBudget;
  const setBudget = control?.setBudget ?? setOwnBudget;

  const picks = useMemo(() => (tvs ? picksFor(tvs, use, budget ? budget * 100 : null) : null), [tvs, use, budget]);
  const rows = (['best', 'value', 'budget'] as PickKind[]).filter((k) => picks?.[k]);

  return (
    <div>
      <div className="grid gap-5">
        <div>
          <p className="text-[15px] text-ink-2 mb-2">{t.home.useLabel}</p>
          <div className="seg" role="group" aria-label={t.home.useLabel}>
            {USE_CASES.map((u) => (
              <button key={u} type="button" aria-pressed={use === u} onClick={() => setUse(u)}>
                {t.use[u]}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="text-[15px] text-ink-2 mb-2">{t.home.budgetLabel}</p>
          <div className="seg" role="group" aria-label={t.home.budgetLabel}>
            <button type="button" aria-pressed={budget === null} onClick={() => setBudget(null)}>
              {t.home.budgetAny}
            </button>
            {BUDGET_STEPS_USD.map((b) => (
              <button key={b} type="button" aria-pressed={budget === b} onClick={() => setBudget(b)}>
                {t.home.budgetUpTo(`$${b.toLocaleString('en-US')}`)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={`mt-8 transition-opacity ${loading ? 'opacity-50' : ''}`} aria-busy={loading}>
        {tvs && tvs.length === 0 && <p className="py-8 text-[17px] text-ink-2">{t.home.picksNoData}</p>}
        {tvs && tvs.length > 0 && rows.length === 0 && <p className="py-8 text-[17px] text-ink-2">{t.home.picksEmpty}</p>}
        {picks &&
          rows.map((k) => {
            const tv = picks[k]!;
            const standIn = control?.standIn ?? null;
            const onPreview = control?.onPreview;
            return (
              <PickRow
                key={k}
                t={t}
                lang={lang}
                kind={k}
                tv={tv}
                useLabel={t.use[use]}
                standStatus={standIn != null ? standFit(tv.stand, standIn).status : null}
                preview={onPreview ? { active: control?.previewSlug === tv.slug, onClick: () => onPreview(tv.slug) } : null}
              />
            );
          })}
      </div>
    </div>
  );
}
