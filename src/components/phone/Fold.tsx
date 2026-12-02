'use client';

import { useEffect, useId, useRef, useState } from 'react';

function Chevron({ open }: { open: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className={`shrink-0 text-ink-2 ${open ? 'rotate-180' : ''}`}>
      <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Phones: a section that stays folded under its title until asked for (store prices,
 * price history, specs). From 1024px up it is simply its contents, always shown.
 * Following a link to its id (the buy bar's "See prices") opens it.
 */
export function Fold({
  id,
  title,
  as: Tag = 'div',
  className = '',
  children,
}: {
  id?: string;
  title: string;
  as?: 'div' | 'aside' | 'section';
  className?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panel = useId();
  const head = useRef<HTMLHeadingElement>(null);
  // opening a section low on the screen brings it up under the top bar, so its contents are in view
  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (!next) return;
    requestAnimationFrame(() => {
      const el = head.current;
      if (!el || el.getBoundingClientRect().top < window.innerHeight * 0.4) return;
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
    });
  };
  useEffect(() => {
    if (!id) return;
    const check = () => {
      if (window.location.hash === `#${id}`) setOpen(true);
    };
    check();
    window.addEventListener('hashchange', check);
    return () => window.removeEventListener('hashchange', check);
  }, [id]);

  return (
    <Tag id={id} className={`max-lg:rounded-[14px] max-lg:bg-[var(--color-panel)] max-lg:px-3.5 ${className}`}>
      <h2 ref={head} className="scroll-mt-14 lg:hidden">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panel}
          onClick={toggle}
          className="flex h-[52px] w-full items-center justify-between gap-3 text-left text-[16px] font-semibold"
        >
          {title}
          <Chevron open={open} />
        </button>
      </h2>
      <div id={panel} className={open ? 'max-lg:pb-4' : 'max-lg:hidden'}>
        {children}
      </div>
    </Tag>
  );
}

type Tone = 'good' | 'warn' | 'bad' | 'neutral';
const BOX: Record<Tone, string> = { good: '#0f7b4b', warn: '#a36f00', bad: '#b23a2e', neutral: '#6b7280' };
const MARK: Record<Tone, string> = {
  good: 'M6.5 12.5l3.8 3.8 7.2-8.3',
  warn: 'M12 6.5v6.5M12 16.8v.4',
  bad: 'M12 6.5v6.5M12 16.8v.4',
  neutral: 'M8.5 12h7',
};

/** Phones, screen three: one verdict (size, placement, use). The answer shows; the reasons unfold. */
export function Verdict({
  tone,
  title,
  text,
  moreLabel,
  children,
}: {
  tone: Tone;
  title: string;
  text: string;
  /** accessible name for the unfold control, e.g. "Size: more" */
  moreLabel: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panel = useId();
  return (
    <li className="border-b border-line">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panel}
        aria-label={`${title}: ${text}. ${moreLabel}`}
        onClick={() => setOpen((v) => !v)}
        className="grid min-h-[60px] w-full grid-cols-[24px_minmax(0,1fr)_18px] items-center gap-2.5 py-2.5 text-left"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="1" y="1" width="22" height="22" rx="6" fill={BOX[tone]} />
          <path d={MARK[tone]} fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="min-w-0">
          <span className="block text-[13px] leading-tight text-ink-2">{title}</span>
          <span className="block text-[16px] font-semibold leading-snug">{text}</span>
        </span>
        <Chevron open={open} />
      </button>
      <div id={panel} hidden={!open} className="pb-4 pl-[34px] text-[15px] text-ink-2">
        {children}
      </div>
    </li>
  );
}
