'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

/*
 * Phones walk the TV flow as a wizard: one question per screen, the room preview pinned
 * above it, the next step pinned at the bottom. Screens live in the URL hash (#size,
 * #place, #use, #refine) so the phone's back button steps back through them.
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

function Chevron({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d={dir === 'left' ? 'M10 3.5 5.5 8 10 12.5' : 'M6 3.5 10.5 8 6 12.5'}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ActionButton({ a, primary }: { a: Action; primary: boolean }) {
  const cls = primary ? 'btn flex-1 !min-h-[52px] !text-[17px]' : 'btn btn-quiet !min-h-[52px] !bg-white !px-5';
  const body = (
    <>
      {a.label}
      {primary && <Chevron dir="right" />}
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

/** One wizard screen. Phones only: the caller hides it from md up. */
export function WizardFrame({
  index,
  labels,
  progressText,
  backLabel,
  onBack,
  preview,
  title,
  sub,
  children,
  primary,
  secondary,
}: {
  /** 1-based screen number */
  index: number;
  /** one short label per screen, for the progress segments */
  labels: string[];
  progressText: string;
  backLabel: string;
  onBack?: () => void;
  preview?: React.ReactNode;
  title: string;
  sub?: string;
  children: React.ReactNode;
  primary: Action;
  secondary?: Action;
}) {
  // a new screen starts at its top (the pinned preview and the question)
  const top = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const el = top.current;
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY;
    if (Math.abs(window.scrollY - y) > 2) window.scrollTo({ top: y });
  }, [index]);

  return (
    <div ref={top} className="band flex min-h-[100dvh] flex-col">
      <div className="sticky top-0 z-20 -mx-5 bg-[var(--color-panel)] px-5 pt-3 pb-3">
        <div className="flex items-center gap-3">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              aria-label={backLabel}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-ink shadow-[inset_0_0_0_1px_var(--color-line)]"
            >
              <Chevron dir="left" />
            </button>
          ) : (
            <span className="h-9 w-9 shrink-0" aria-hidden="true" />
          )}
          <div className="min-w-0 flex-1">
            <ol className="flex gap-1" aria-hidden="true">
              {labels.map((l, i) => (
                <li key={l} className={`h-1.5 flex-1 rounded-full ${i + 1 < index ? 'bg-ink' : i + 1 === index ? 'bg-tape' : 'bg-[#d5dbe2]'}`} />
              ))}
            </ol>
            <p className="mt-1.5 text-[13px] font-medium text-ink-2">{progressText}</p>
          </div>
        </div>
        {preview && <div className="mt-3 overflow-hidden rounded-[14px] shadow-[0_0_0_1px_var(--color-line)]">{preview}</div>}
      </div>

      <div className="flex-1 pb-6">
        <p role="heading" aria-level={1} className="mt-3 cond text-[32px] font-[820] leading-[1.02]">
          {title}
        </p>
        {sub && <p className="mt-2 text-[16px] text-ink-2">{sub}</p>}
        <div className="mt-5">{children}</div>
      </div>

      <div className="sticky bottom-0 z-20 -mx-5 border-t border-line bg-[var(--color-panel)] px-5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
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
}: {
  selected: boolean;
  onSelect: () => void;
  title: React.ReactNode;
  hint?: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`flex w-full items-center gap-3 rounded-[14px] px-4 py-3.5 text-left transition-shadow ${
        selected ? 'bg-white shadow-[inset_0_0_0_2px_var(--color-ink)]' : 'bg-white shadow-[inset_0_0_0_1px_var(--color-line)]'
      }`}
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
