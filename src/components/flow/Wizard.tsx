'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AppBar } from '@/components/app/AppBar';
import type { Lang } from '@/lib/i18n/copy';

/*
 * Phones walk the buying flows as a full-screen wizard: the flow's own top bar, a large
 * preview pinned under it, one question, and the next step pinned at the bottom.
 * Screens live in the URL hash (#size, #place, #use, #refine…) so the phone's back
 * button steps back through them.
 */

const EVENT = 'wss-wizard';

/** Go to a wizard screen (null = the page itself), adding a history entry. */
export function goWizard(step: string | null) {
  const url = `${window.location.pathname}${window.location.search}${step ? `#${step}` : ''}`;
  window.history.pushState(window.history.state, '', url);
  window.dispatchEvent(new Event(EVENT));
}

/** The current wizard screen from the hash; `fallback` when the hash isn't one of `steps`. */
export function useWizardStep<T extends string>(steps: readonly T[], fallback: T | null): T | null {
  const [step, setStep] = useState<T | null>(fallback);
  useEffect(() => {
    const read = () => {
      const h = window.location.hash.slice(1) as T;
      setStep(steps.includes(h) ? h : fallback);
    };
    read();
    window.addEventListener('popstate', read);
    window.addEventListener('hashchange', read);
    window.addEventListener(EVENT, read);
    return () => {
      window.removeEventListener('popstate', read);
      window.removeEventListener('hashchange', read);
      window.removeEventListener(EVENT, read);
    };
    // the step list is a constant for each wizard
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return step;
}

type Action = { label: string; onClick?: () => void; href?: string };

function Chevron() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ActionButton({ a, primary }: { a: Action; primary: boolean }) {
  const cls = primary ? 'btn flex-1 !min-h-[54px] !text-[17px]' : 'btn btn-quiet !min-h-[54px] !bg-white !px-5';
  const body = (
    <>
      {a.label}
      {primary && <Chevron />}
    </>
  );
  return a.href ? (
    <Link href={a.href} className={cls}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={a.onClick} className={cls}>
      {body}
    </button>
  );
}

/** One full-screen wizard screen. Phones only: the caller hides it from md up. */
export function WizardFrame({
  lang,
  flowTitle,
  index,
  total,
  backLabel,
  onBack,
  preview,
  title,
  sub,
  children,
  primary,
  secondary,
}: {
  lang: Lang;
  /** "Choose a TV": the top bar's title */
  flowTitle: string;
  /** 1-based screen number, and how many screens the flow has */
  index: number;
  total: number;
  backLabel: string;
  onBack?: () => void;
  preview?: React.ReactNode;
  title: string;
  sub?: string;
  children: React.ReactNode;
  primary: Action;
  secondary?: Action;
}) {
  // a new screen starts at the top
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
  }, [index]);

  return (
    <div className="app-mode band flex min-h-[100dvh] flex-col">
      <AppBar lang={lang} title={flowTitle} step={{ index, total }} back={onBack ? { label: backLabel, onClick: onBack } : undefined} />
      {preview && <div className="sticky top-[68px] z-20 -mx-5 border-y border-line bg-white">{preview}</div>}

      <div className="flex-1 pt-5 pb-6">
        <p role="heading" aria-level={1} className="cond text-[30px] font-[820] leading-[1.04]">
          {title}
        </p>
        {sub && <p className="mt-1.5 text-[15px] text-ink-2">{sub}</p>}
        <div className="mt-5">{children}</div>
      </div>

      <div className="sticky bottom-0 z-20 -mx-5 bg-[var(--color-panel)] px-5 pt-2 pb-[max(14px,env(safe-area-inset-bottom))]">
        <div className="flex gap-3">
          {secondary && <ActionButton a={secondary} primary={false} />}
          <ActionButton a={primary} primary />
        </div>
      </div>
    </div>
  );
}

/** A large tappable choice for a wizard screen. */
export function WizardOption({
  selected,
  onSelect,
  title,
  hint,
  compact = false,
}: {
  selected: boolean;
  onSelect: () => void;
  title: React.ReactNode;
  hint?: string;
  /** tiles in a two-column grid: no radio dot, text stacked */
  compact?: boolean;
}) {
  const ring = selected ? 'shadow-[inset_0_0_0_2px_var(--color-ink)]' : 'shadow-[inset_0_0_0_1px_var(--color-line)]';
  if (compact) {
    return (
      <button
        type="button"
        role="radio"
        aria-checked={selected}
        onClick={onSelect}
        className={`flex h-full w-full flex-col items-start rounded-[14px] bg-white px-3.5 py-3 text-left ${ring}`}
      >
        <span className="text-[16px] font-semibold leading-snug">{title}</span>
        {hint && <span className="mt-1 text-[13px] leading-snug text-ink-2">{hint}</span>}
      </button>
    );
  }
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`flex w-full items-center gap-3 rounded-[14px] bg-white px-4 py-3.5 text-left ${ring}`}
    >
      <span
        aria-hidden="true"
        className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${selected ? 'bg-ink' : 'shadow-[inset_0_0_0_1.5px_var(--color-line-strong)]'}`}
      >
        {selected && <span className="h-2 w-2 rounded-full bg-white" />}
      </span>
      <span className="min-w-0">
        <span className="block text-[17px] font-semibold leading-snug">{title}</span>
        {hint && <span className="mt-0.5 block text-[14px] text-ink-2">{hint}</span>}
      </span>
    </button>
  );
}
